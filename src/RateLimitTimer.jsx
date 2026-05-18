import { useEffect } from "react"

const URLS = [
	"https://www.faceit.com/api/users/v1/nicknames/Darbe",
	"https://www.faceit.com/api/statistics/v1/cs2/players/d320a6e2-898f-49f6-99e9-d630c5ed3252/match-rounds",
	"https://www.faceit.com/api/users/v1/nicknames/Yveldi",
	"https://www.faceit.com/api/statistics/v1/cs2/players/cd4b89e4-53a5-42c5-bcda-6ce400b3e8f8/match-rounds",
	"https://faceit-api-proxy.bw-dev.workers.dev/users/v1/nicknames/Kawppa",
	"https://www.faceit.com/api/statistics/v1/cs2/players/d2e1d1d1-1d43-484a-83a1-a2b5aa53900c/match-rounds",
]

const RETRY_INTERVAL_MS = 500
const HAMMER_INTERVAL_MS = 400

function sleep(ms) {
	return new Promise((resolve) =>
		setTimeout(resolve, ms),
	)
}

async function runRateLimitTimer() {
	console.log(
		`[1/3] Hammering ${URLS.length} URL(s) until we hit a 429...`,
	)

	let hit429 = false
	let attempts = 0
	const hammerStart = Date.now()

	while (!hit429) {
		const url = URLS[attempts % URLS.length]
		const res = await fetch(url)
		attempts++
		console.log(
			`  → Attempt ${attempts} (${url}): ${res.status}`,
		)

		if (res.status === 429) {
			hit429 = true
			const hammerElapsed = (
				(Date.now() - hammerStart) /
				1000
			).toFixed(2)
			console.log(
				`\n[2/3] 429 received after ${attempts} attempt(s) and ${hammerElapsed}s. Starting rate limit timer...`,
			)
		} else {
			await sleep(HAMMER_INTERVAL_MS)
		}
	}

	const rateLimitStart = Date.now()

	let cleared = false
	let retries = 0
	while (!cleared) {
		await sleep(RETRY_INTERVAL_MS)
		const url = URLS[retries % URLS.length]
		const res = await fetch(url)
		retries++
		console.log(
			`  → Retry ${retries} (${url}): ${res.status}`,
		)

		if (res.status !== 429) {
			cleared = true
			const elapsed = (
				(Date.now() - rateLimitStart) /
				1000
			).toFixed(2)
			console.log(
				`\n[3/3] Rate limit cleared after ${elapsed} seconds.`,
			)
		}
	}
}

export default function RateLimitTimer() {
	useEffect(() => {
		runRateLimitTimer()
	}, [])

	return null
}
