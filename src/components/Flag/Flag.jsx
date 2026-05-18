import { useState, useEffect } from "react"
import xkFlag from "./Kosovo.svg"

const flagModules = import.meta.glob(
	"/node_modules/flagpack-core/svg/*/*.svg",
	{ eager: true },
)

function fixCode(code) {
	const upper = code.toUpperCase()
	return upper === "GB" ? "GB-UKM" : upper
}

function getFlag(size, code) {
	const realCode = fixCode(code)
	const key = `/node_modules/flagpack-core/svg/${size}/${realCode}.svg`
	return flagModules[key]?.default ?? null
}

export default function Flag({
	code = "NL",
	size = "m",
	gradient = "",
	className = "",
}) {
	const lowerSize = size.toLowerCase()
	const lowerGradient = gradient.toLowerCase()
	const [flagSrc, setFlagSrc] = useState(() =>
		getFlag(lowerSize, code),
	)

	useEffect(() => {
		if (code === "xk") {
			setFlagSrc(xkFlag)
		} else setFlagSrc(getFlag(lowerSize, code))
	}, [code, lowerSize])

	return (
		<div
			className={`flag border-radius ${lowerGradient} size-${lowerSize} ${className}`.trim()}
		>
			{flagSrc ? (
				<img
					src={flagSrc}
					alt={`Flag of ${code}`}
				/>
			) : (
				<p>{code}</p>
			)}
		</div>
	)
}
