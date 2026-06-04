// ============================================================================
// MatchOverview
// ----------------------------------------------------------------------------
// Shared component for rendering a single Faceit match. Used by multiple
// pages, so it accepts the matchID either from the route (useParams) or from
// a prop, whichever is present.
//
// Layout:
//     [ team 1 column ] [ BanSuggestion ] [ team 2 column ]
//
// Data flow (single useEffect, top to bottom):
//   1. GET /match/v2/match/{id}              → match payload
//   2. resolveMapPool(payload)               → mapPool + thumbnails
//   3. For each team, for each player:
//        GET /users/v1/users/{id}            → profile (having games.cs2.faceit_elo proves that they play CS2 on Faceit and their profile has the data we need)
//        getPlayerStats(profile)             → per-map [rating, winRate, count]
//        computePlayerWinrate(stats)         → per-map score
//      While iterating, record which team contains `props.mainPlayer` (if any)
//      so BanSuggestion can highlight the correct side rather than always defaulting to team 1.
//   4. setTeams(...) once everything is set.
//
// Render-time math:
//   - computeTeamScores aggregates per-player winrates weighted by elo.
//   - Results feed both <PlayerStats> (orange team summary) and <BanSuggestion>.
//
// If you're adding new derived data: compute it during render from `teams`
// rather to avoid adding a second useEffect. The previous version had two
// effects and the render-order bugs caused the
// mapPool/thumbnail desync as well as a total crash.
// ============================================================================

import "./MatchOverview.css"
import {
	Fragment,
	useEffect,
	useState,
} from "react"
import { useParams } from "react-router"
import { TbUserSquareRounded } from "react-icons/tb"
import {
	calculatePlayerWinrate,
	defaultMapPool,
	defaultMapThumbnail,
	faceitAPI,
	fetchWithRetry,
	getPlayerStats,
} from "../../utils"
import PlayerCard from "../PlayerCard/PlayerCard"
import PlayerStats from "../PlayerStats/PlayerStats"
import BanSuggestion from "../BanSuggestion/BanSuggestion"
import LoadingDot from "../LoadingDot/LoadingDot"

// ---------------------------------------------------------------------------
// Data fetching
// ---------------------------------------------------------------------------
// All HTTP goes through fetchWithRetry (see utils.js) which serialises through
// a shared queue and handles 429 backoff globally.
// The fetchWithRetry component was created specifically with Faceit's rate-limits in mind.
// Don't call `fetch()`
// directly or you'll bypass the rate limiter and trigger 429s.

async function fetchMatchPayload(matchID) {
	const res = await fetchWithRetry(
		`${faceitAPI}/match/v2/match/${matchID}`,
	)
	return (await res.json()).payload
}

// we fetch by player id (not nickname). The match roster gives us ids
// directly, and ids are stable across nickname changes.
async function fetchPlayerProfile(playerID) {
	const res = await fetchWithRetry(
		`${faceitAPI}/users/v1/users/${playerID}`,
	)
	return (await res.json()).payload
}

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

/**
 * Decide which map pool to show ban suggestions for.
 *
 * The match endpoint may give us:
 *   - payload.maps                                  (without a number - if the match is in a voting stage)
 *   - payload.matchCustom.tree.map.values.value     (with a number - if the match has started)

 * IMPORTANT: mapPool and thumbnails must come from the same source. Mixing
 * "default pool + response thumbnails" used to leave 7 out of 8 maps with
 * undefined thumbnail URLs. Always return them as a pair.
 */
function resolveMapPool(payload) {
	const candidates =
		payload.maps ??
		payload.matchCustom?.tree?.map?.values
			?.value ??
		[]

	if (candidates.length >= 2) {
		return {
			mapPool: candidates.map(
				(m) => m.class_name,
			),
			thumbnails: Object.fromEntries(
				candidates.map((m) => [
					m.class_name,
					m.image_sm,
				]),
			),
		}
	}
	return {
		mapPool: defaultMapPool,
		thumbnails: { ...defaultMapThumbnail },
	}
}

/**
 * Convert a player's raw stats into a per-map "winrate score" (higher = better).
 *
 * `stats` shape (from getPlayerStats in utils.js):
 *   { de_mirage: [rating, winRate, matchCount], de_nuke: [...], ... }
 *
 * Only contains entries for maps the player has actually played recently.
 * Returns {} for brand-new accounts with no rated history. Callers must
 * treat a missing map entry as "no data," not zero.
 */
function computePlayerWinrate(stats) {
	const result = {}
	for (const [
		mapName,
		[rating, winRate, count],
	] of Object.entries(stats)) {
		result[mapName] = calculatePlayerWinrate(
			rating,
			winRate,
			count,
		)
	}
	return result
}

/**
 * Roll up a team's per-player winrates into a single per-map team score.
 *
 * Weighting: each player's contribution is winrate * their elo, divided by
 * total team elo. So a high-elo player's opinion of a map matters more.
 *
 * Edge cases this guards against:
 *   - A player with no recent matches on `map` (skip them in the sum).
 *   - A roster where everyone has 0 elo (literally impossible but we might get that value due to a bug).
 *   - A profile missing games.cs2 entirely (treat elo as 0).
 *
 * Returns { scoreByMap, totalElo } so the caller can hand both to
 * BanSuggestion without recomputing.
 */
function computeTeamScores(roster, mapPool) {
	const totalElo = roster.reduce(
		(sum, p) =>
			sum +
			(p.profile.games?.cs2?.faceit_elo ?? 0),
		0,
	)
	const scoreByMap = {}
	for (const map of mapPool) {
		let weighted = 0
		for (const p of roster) {
			const wr = p.winrate[map]
			const elo =
				p.profile.games?.cs2?.faceit_elo ?? 0
			if (typeof wr === "number")
				weighted += wr * elo
		}
		scoreByMap[map] =
			totalElo > 0
				? Math.floor(weighted / totalElo)
				: 0
	}
	return { scoreByMap, totalElo }
}

// ---------------------------------------------------------------------------
// MAIN COMPONENT. the shining star
// ---------------------------------------------------------------------------

export default function MatchOverview({
	matchId: propMatchId,
	mainPlayer,
}) {
	// Accept matchID from either a prop (when embedded in another page) or
	// from the route (when this component is the page itself).
	const params = useParams()
	const matchID = propMatchId ?? params.matchID

	// `teams` shape once loaded:
	//   [
	//     {
	//       name: "team_foo",
	//       avatar: "https://...",
	//       roster: [
	//         { profile: <faceit profile payload>, winrate: { de_mirage: 42, ... } },
	//         ...
	//       ],
	//     },
	//     { ...second team... },
	//   ]
	// `null` means "still loading" (or load failed, see console).
	const [teams, setTeams] = useState(null)
	const [mapPool, setMapPool] = useState(
		defaultMapPool,
	)
	const [mapThumbnails, setMapThumbnails] =
		useState({
			...defaultMapThumbnail,
		})

	// Which team (0 or 1) contains `mainPlayer`. Used by BanSuggestion to
	// orient the suggestion ("you should ban X"). Defaults to 0 if no
	// mainPlayer is supplied or the player isn't in this match.
	const [mainTeamIndex, setMainTeamIndex] =
		useState(0)

	useEffect(() => {
		// `cancelled` prevents setState if the user navigates away mid-load.
		// All the await-ed work above the setState calls keeps running, but
		// the results get discarded. That's fine, the requests are cheap and
		// the queue keeps the rate limit happy either way.
		let cancelled = false

		async function load() {
			try {
				const payload =
					await fetchMatchPayload(matchID)
				const { mapPool: pool, thumbnails } =
					resolveMapPool(payload)

				// Build up the enriched roster sequentially. Each `await`
				// here goes through the shared fetch queue in utils.js, so
				// parallelising with Promise.all wouldn't fire any faster.
				// It would just queue up the same way. Sequential is easier
				// to reason about and to log.
				const enrichedTeams = []
				let foundMainTeam = 0
				let teamIdx = 0
				for (const team of Object.values(
					payload.teams,
				)) {
					const roster = []
					for (const player of team.roster) {
						// Match against the roster nickname (not the fetched
						// profile) so we record the team even if the profile
						// fetch later fails or returns nothing useful.
						if (
							mainPlayer &&
							player.nickname === mainPlayer
						) {
							foundMainTeam = teamIdx
						}
						const profile =
							await fetchPlayerProfile(player.id)
						if (!profile?.id) continue
						const stats =
							await getPlayerStats(profile)
						roster.push({
							profile,
							winrate:
								computePlayerWinrate(stats),
						})
					}
					enrichedTeams.push({
						name: team.name,
						avatar: team.avatar,
						roster,
					})
					teamIdx++
				}

				if (cancelled) return
				setMapPool(pool)
				setMapThumbnails(thumbnails)
				setMainTeamIndex(foundMainTeam)
				setTeams(enrichedTeams)
			} catch (err) {
				// Failures here usually mean a non-retryable HTTP status from
				// fetchWithRetry, or the match endpoint returned a shape we
				// didn't expect. Check the console for details.
				console.error("Failed to load match", err)
			}
		}

		load()
		return () => {
			cancelled = true
		}
	}, [matchID, mainPlayer])

	// Per-team aggregates are cheap to compute and depend only on `teams` and
	// `mapPool`. Computing them at render time (rather than storing them in
	// state) means there's no possibility of `teams` and `teamSummaries`
	// drifting out of sync - a class of bug the old version had.
	const teamSummaries =
		teams?.map((team) => ({
			...team,
			...computeTeamScores(team.roster, mapPool),
		})) ?? []
	const [teamOne, teamTwo] = teamSummaries
	const ready = teamOne && teamTwo

	return (
		<div className="teams-wrapper">
			{!ready && <LoadingDot />}
			<div className="teams-main">
				<TeamColumn
					team={teamOne}
					side="left"
					mapPool={mapPool}
				/>
				<div className="ban-middle">
					{/* Both teams must be loaded before suggesting - the
					    component dereferences winrate[map] for each map. */}
					{ready && (
						<BanSuggestion
							teamOne={toBanSuggestionTeam(
								teamOne,
							)}
							teamTwo={toBanSuggestionTeam(
								teamTwo,
							)}
							mapPool={mapPool}
							mapThumbnail={mapThumbnails}
							mainTeam={mainTeamIndex}
						/>
					)}
				</div>
				<TeamColumn
					team={teamTwo}
					side="right"
					mapPool={mapPool}
				/>
			</div>
		</div>
	)
}

// ---------------------------------------------------------------------------
// Subcomponents / view helpers
// ---------------------------------------------------------------------------

/**
 * Adapter from our internal team shape to the prop shape BanSuggestion wants.
 * Keep this thin. If BanSuggestion's props change, update here, not the
 * component's internal data model.
 */
function toBanSuggestionTeam(team) {
	return {
		name: team.name,
		winrate: team.scoreByMap,
		elo: team.totalElo,
	}
}

/**
 * A single team's column: name + team-level stats strip + per-player cards.
 *
 * The `side` prop ("left" | "right") controls two things:
 *   - Which order the avatar and name appear in (toward the centre of the page).
 *   - Which CSS classes get applied (`.teamName left|right`, `.teamMembers
 *     left|right`, `.teamStats left` for symmetry with the original markup).
 *
 * Avatar fallback: if `team.avatar` is missing or the image fails to load
 * (broken URL, blocked by extension, etc.) we swap to the TbUserSquareRounded
 * icon. The error state is local to each column - one team's broken avatar
 * doesn't affect the other.
 *
 * Returns an empty <div /> when `team` is missing so the parent grid keeps
 * its three columns and doesn't collapse before data arrives.
 */
function TeamColumn({ team, side, mapPool }) {
	const [avatarFailed, setAvatarFailed] =
		useState(false)
	if (!team) return <div />

	const avatarNode =
		!team.avatar || avatarFailed ? (
			<TbUserSquareRounded
				style={{ width: 70, height: 70 }}
				className="avatar"
			/>
		) : (
			<img
				src={team.avatar}
				onError={() => setAvatarFailed(true)}
				alt=""
			/>
		)

	const nameContent =
		side === "left" ? (
			<>
				<span>{team.name}</span>
				{avatarNode}
			</>
		) : (
			<>
				{avatarNode}
				<span>{team.name}</span>
			</>
		)

	// The original markup put `teamStats left` on the left and bare
	// `teamStats` on the right. Preserved here so existing CSS keeps working.
	const teamStatsClass =
		side === "left"
			? "teamStats left"
			: "teamStats"

	return (
		<div>
			<span className={`teamName ${side}`}>
				{nameContent}
			</span>
			<span className={teamStatsClass}>
				<PlayerStats
					stats={team.scoreByMap}
					mapPool={mapPool}
					backgroundColor="#C94300"
				/>
			</span>
			<span className={`teamMembers ${side}`}>
				{team.roster.map((p) => (
					<Fragment key={p.profile.id}>
						<PlayerCard
							player={p.profile}
							elo={
								p.profile.games?.cs2?.faceit_elo
							}
						/>
						<PlayerStats
							stats={p.winrate}
							mapPool={mapPool}
						/>
					</Fragment>
				))}
			</span>
		</div>
	)
}
