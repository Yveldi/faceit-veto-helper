import { useParams } from "react-router"
import { useState, useEffect } from "react"
import PlayerCard from "../../components/PlayerCard/PlayerCard"
import "./Results.css"
import {
	faceitAPI,
	fetchWithRetry,
} from "../../utils"
import MatchOverview from "../../components/MatchOverview/MatchOverview"
import { GrReturn } from "react-icons/gr"

export default function Results() {
	const { username } = useParams()
	const [matchId, setMatchId] = useState(null)
	// let lastMatchId = null

	let [playerInfo, setPlayerInfo] = useState(null)
	useEffect(() => {
		fetchWithRetry(
			`${faceitAPI}/users/v1/nicknames/${username}`,
		)
			.then((res) => res.json())
			.then((data) => data.payload)
			.then(setPlayerInfo)
	}, [])

	useEffect(() => {
		if (!playerInfo) return
		const id = setInterval(async () => {
			const res = await fetchWithRetry(
				`${faceitAPI}/match/v1/matches/groupByState?userId=${playerInfo.id}`,
			)
			const data = await res.json()
			const match =
				data.payload.READY?.[0] ??
				data.payload.ONGOING?.[0]
			if (!match) {
				setMatchId(null)
				return
			}
			setMatchId(match.id)
		}, 2000)

		return () => {
			clearInterval(id)
		}
	}, [playerInfo])

	if (
		playerInfo &&
		(!playerInfo.games || !playerInfo.games.cs2)
	) {
		return (
			<div className="noGames">
				<span>
					CS2 elo information not found for{" "}
				</span>
				<span className="username">
					{username}
				</span>
			</div>
		)
	}
	return (
		playerInfo &&
		playerInfo.games &&
		playerInfo.games.cs2 && (
			<>
				<div className="playerCard flex j-center">
					<PlayerCard
						player={{
							...playerInfo,
							nickname: username,
						}}
						elo={playerInfo.games.cs2.faceit_elo}
						key={playerInfo.id}
					/>
				</div>
				{matchId && (
					<MatchOverview
						key={matchId}
						matchId={matchId}
						mainPlayer={username}
					/>
				)}
			</>
		)
	)
}
