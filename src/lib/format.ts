/** 214 -> "3:34", 3725 -> "1:02:05" */
export function formatTime(totalSeconds: number | undefined): string {
	if (!totalSeconds || !Number.isFinite(totalSeconds) || totalSeconds < 0) return '0:00';
	const s = Math.floor(totalSeconds);
	const h = Math.floor(s / 3600);
	const m = Math.floor((s % 3600) / 60);
	const sec = String(s % 60).padStart(2, '0');
	return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}
