import { defaultMapPool } from "../../utils"
import "./BanSuggestion.css"
import { prettifyMapName } from "../../utils"

export default function BanSuggestion({
	teamOne, // these will be objects with the following properties:
	teamTwo, // name, winrate (array), elo
	mapPool,
	mainTeam = 0,
	eloImpact = true,
	mapThumbnail,
}) {
	// console.log(`TeamOne:`)
	// console.log(teamOne)
	// console.log(`TeamTwo:`)
	// console.log(teamTwo)
	// console.log(mapPool)

	let baseWinrate = 0.5 // base win probability of team 1
	const winrateForMap = {}
	let teamBase

	if (mainTeam === 0) {
		teamBase = teamOne
	} else {
		teamBase = teamTwo
	}

	if (eloImpact) {
		const totalElo = teamOne.elo + teamTwo.elo
		baseWinrate = teamOne.elo / totalElo
	}

	baseWinrate *= 2 // Multiplying base winrate by 2 because it is essentially a winrate multiplier
	if (teamOne.winrate && teamTwo.winrate) {
		for (const map of mapPool) {
			const totalWinrate =
				teamOne.winrate[map] +
				teamTwo.winrate[map]
			const winOdds =
				(teamBase.winrate[map] / totalWinrate) *
				baseWinrate
			winrateForMap[map] = Number(
				(winOdds * 100).toFixed(0),
			)
		}
	}
	return (
		teamBase && (
			<div className="banSuggestion-main flex j-center a-center">
				<p className="banSuggestion-title">
					<span>Suggested ban route for </span>
					<span className="mainTeamName">
						{teamBase.name}
					</span>
				</p>
				<span className="banSuggestion-bans flex">
					{Object.entries(winrateForMap)
						.sort(
							([mapA, oddsA], [mapB, oddsB]) =>
								oddsA - oddsB,
						)
						.map(([map, winOdds]) => {
							const hue = (winOdds / 100) * 120 // 0 = red, 60 = yellow, 120 = green. convenient.
							return (
								<span
									key={map}
									className="banSuggestion-map-root"
								>
									<img src={mapThumbnail[map]} />
									<span
										key={map}
										className="banSuggestion-map-text j-center a-center"
										style={{
											color: `hsl(${hue}, 100%, 40%)`,
										}}
									>
										<div>
											{prettifyMapName(map)}
										</div>
										<div>{winOdds}%</div>
									</span>
								</span>
							)
						})}
				</span>
			</div>
		)
	)
}
