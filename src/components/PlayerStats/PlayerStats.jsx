import "./PlayerStats.css"
import {
	defaultMapPool,
	prettifyMapName,
} from "../../utils"
import { calculatePlayerWinrate } from "../../utils"

export default function PlayerStats({
	// 0: Rating, 1: Winrate, 2: No of matches
	stats,
	mapPool = defaultMapPool,
	backgroundColor = "#15171f",
}) {
	return (
		<span
			className="PlayerStatCard"
			style={{ backgroundColor }}
		>
			{mapPool.map((map) => {
				const prettyName = prettifyMapName(map)
				return (
					<div className="map" key={map}>
						<span className="mapName">
							{prettyName}
						</span>
						<span className="rating">
							{stats[map] ? stats[map] : 0}
						</span>
					</div>
				)
			})}
		</span>
	)
}
