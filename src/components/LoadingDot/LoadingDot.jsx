import "./LoadingDot.css"

export default function LoadingDot() {
	return (
		<div id="loadingDot" className="mono">
			<span className="flashing">•</span>{" "}
			Loading...
		</div>
	)
}
