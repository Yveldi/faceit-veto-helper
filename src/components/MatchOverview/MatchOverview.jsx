import "./MatchOverview.css"
import { useParams } from "react-router"
import {
	defaultMapPool,
	defaultMapThumbnail,
	faceitAPI,
	fetchWithRetry,
} from "../../utils"
import { useEffect, useState } from "react"
import PlayerCard from "../PlayerCard/PlayerCard"
import {
	getPlayerStats,
	prettifyMapName,
} from "../../utils"
import PlayerStats from "../PlayerStats/PlayerStats"
import { calculatePlayerWinrate } from "../../utils"
import BanSuggestion from "../BanSuggestion/BanSuggestion"
import LoadingDot from "../LoadingDot/LoadingDot"
import { TbUserSquareRounded } from "react-icons/tb"

export default function MatchOverview(props) {
	let { matchID } = useParams()
	if (props.matchId) {
		matchID = props.matchId
	}
	const [teams, setTeams] = useState([])
	const [mapPool, setMapPool] = useState([])
	const [rosterRender, setRosterRender] =
		useState([])
	const teamWinProbCalculation = []
	const teamWinProbElo = []
	const [teamElo, setTeamElo] = useState([])
	const [teamWinProb, setTeamWinProb] = useState(
		[],
	)
	const teamAvatar = []
	const [renderTeamAvatar, setRenderTeamAvatar] =
		useState()
	const teamWinProbTotal = []
	let mapThumbnail = defaultMapThumbnail
	const [
		renderedMapThumbnail,
		setRenderedMapThumbnail,
	] = useState({})
	const [mainTeam, setMainTeam] = useState(0)
	const [avatarErrorOne, setAvatarErrorOne] =
		useState(true)
	const [avatarErrorTwo, setAvatarErrorTwo] =
		useState(true)

	useEffect(() => {
		async function fetchMatch() {
			try {
				const res = await fetchWithRetry(
					`${faceitAPI}/match/v2/match/${matchID}`,
				)
				const data = await res.json()
				const mapPoolData = data.payload.maps
					? data.payload.maps
					: data.payload.matchCustom.tree.map
								.values.value
						? data.payload.matchCustom.tree.map
								.values.value
						: mapPool
				const mapArray = []

				if (mapPoolData !== mapPool) {
					mapPoolData.map((map) => {
						mapArray.push(map.class_name)
						mapThumbnail[map.class_name] =
							map.image_sm
					})
				}
				setMapPool(mapArray)
				const teamList = []
				for (const team of Object.values(
					data.payload.teams,
				)) {
					const playerList = []
					for await (const player of team.roster) {
						await fetchWithRetry(
							`${faceitAPI}/users/v1/users/${player.id}`,
						)
							.then((res) => res.json())
							.then((data) =>
								playerList.push(data.payload),
							)
					}
					teamList.push({
						...team,
						roster: playerList,
					})
				}
				setTeams(teamList)
				setRenderedMapThumbnail(mapThumbnail)
			} catch (error) {
				console.error(error)
			}
		}
		fetchMatch()
	}, [])
	const teamWinRate = {}
	const teamRating = {}
	useEffect(() => {
		if (mapPool.length < 2) {
			setMapPool(defaultMapPool)
		}
	}, [mapPool])
	// teams.map(team =>
	//     team.roster.
	// )
	useEffect(() => {
		async function a() {
			const result = teams.map(
				(teamMapped, index) => {
					teamAvatar[index] = teamMapped.avatar
					return teamMapped.roster.map(
						async (player) => {
							if (!player || !player.nickname)
								return null
							if (
								player.nickname ===
								props.mainPlayer
							) {
								setMainTeam(index)
							}
							const stats =
								await getPlayerStats(player)
							const winProbability =
								Object.entries(stats)
									.map(([mapName, stats]) => {
										return {
											[mapName]:
												calculatePlayerWinrate(
													stats[0],
													stats[1],
													stats[2],
												),
										}
									})
									.reduce((acc, curr) => ({
										...acc,
										...curr,
									}))
							if (!teamWinProbCalculation[index])
								teamWinProbCalculation[index] = []
							teamWinProbCalculation[index].push(
								Object.entries(
									winProbability,
								).map(([key, value]) => {
									return {
										[key]:
											value *
											player.games.cs2.faceit_elo,
									}
								}),
							)
							if (!teamWinProbElo[index])
								teamWinProbElo[index] = 0
							teamWinProbElo[index] +=
								player.games.cs2.faceit_elo
							teamWinProbTotal[index] = mapPool
								.map((map) => {
									return {
										[map]: Math.floor(
											teamWinProbCalculation[
												index
											]
												.flatMap(
													(innerArray) =>
														innerArray,
												)
												.reduce((acc, obj) => {
													if (
														obj[map] !== undefined
													) {
														return acc + obj[map]
													}
													return acc
												}, 0) /
												teamWinProbElo[index],
										),
									}
								})
								.reduce((acc, curr) => ({
									...acc,
									...curr,
								}))
							return (
								<>
									<PlayerCard
										player={player}
										key={player.id}
										elo={
											player.games.cs2.faceit_elo
										}
									/>
									<PlayerStats
										stats={winProbability}
										mapPool={mapPool}
									/>
								</>
							)
						},
					)
				},
			)
			setRosterRender(result)
			setRenderTeamAvatar(teamAvatar)
			setTeamWinProb(teamWinProbTotal)
			setTeamElo(teamWinProbElo)
			if (teamAvatar[0] !== undefined)
				setAvatarErrorOne(false)
			if (teamAvatar[1] !== undefined)
				setAvatarErrorTwo(false)
		}
		a()
	}, [teams])

	return (
		<div className="teams-wrapper">
			{renderTeamAvatar &&
				!renderTeamAvatar[1] && <LoadingDot />}
			<div className="teams-main">
				{/* team 1 */}
				<div>
					<span className="teamName left">
						{renderTeamAvatar &&
							renderTeamAvatar[1] && (
								<>
									{teams[0].name}
									{avatarErrorOne ? (
										<TbUserSquareRounded
											style={{
												width: 70,
												height: 70,
											}}
											className="avatar"
										/>
									) : (
										<img
											src={renderTeamAvatar[0]}
											onError={(e) => {
												console.log(e)
												setAvatarErrorOne(true)
											}}
										/>
									)}
								</>
							)}
					</span>
					<span className="teamStats left">
						{teamWinProb && teamWinProb[0] && (
							<PlayerStats
								stats={teamWinProb[0]}
								mapPool={mapPool}
								backgroundColor="#C94300"
							/>
						)}
					</span>
					<span className="teamMembers left">
						{rosterRender[0]}
					</span>
				</div>
				<div className="ban-middle">
					{teamWinProb && teamWinProb[1] && (
						<BanSuggestion
							teamOne={{
								name: teams[0].name,
								winrate: teamWinProb[0],
								elo: teamElo[0],
							}}
							teamTwo={{
								name: teams[1].name,
								winrate: teamWinProb[1],
								elo: teamElo[1],
							}}
							mapPool={mapPool}
							mapThumbnail={renderedMapThumbnail}
							mainTeam={mainTeam}
						/>
					)}
				</div>
				{/* team 2 */}
				<div>
					<span className="teamName right">
						{renderTeamAvatar &&
							renderTeamAvatar[1] && (
								<>
									{" "}
									{avatarErrorTwo ? (
										<TbUserSquareRounded
											style={{
												width: 70,
												height: 70,
											}}
											className="avatar"
										/>
									) : (
										<img
											src={renderTeamAvatar[1]}
											onError={(e) =>
												setAvatarErrorTwo(true)
											}
										/>
									)}
									{teams[1].name}
								</>
							)}
					</span>
					<span className="teamStats">
						{teamWinProb && teamWinProb[1] && (
							<PlayerStats
								stats={teamWinProb[1]}
								mapPool={mapPool}
								backgroundColor="#C94300"
							/>
						)}
					</span>
					<span className="teamMembers right">
						{rosterRender[1]}
					</span>
				</div>
			</div>
		</div>
	)
}
