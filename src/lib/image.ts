/**
 * Square-crop and shrink an image before uploading it as a playlist cover, so covers are
 * small (~50-150 KB JPEG) no matter how big the original photo is.
 */
export async function resizeCover(file: Blob, size = 600): Promise<Blob> {
	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(file);
	} catch {
		throw new Error("That image format isn't supported. Try a JPEG or PNG.");
	}
	const side = Math.min(bitmap.width, bitmap.height);
	const out = Math.min(size, side);
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = out;
	const ctx = canvas.getContext('2d');
	if (!ctx) throw new Error('Could not process that image.');
	ctx.drawImage(
		bitmap,
		(bitmap.width - side) / 2,
		(bitmap.height - side) / 2,
		side,
		side,
		0,
		0,
		out,
		out
	);
	bitmap.close();
	return new Promise((resolve, reject) =>
		canvas.toBlob(
			(blob) => (blob ? resolve(blob) : reject(new Error('Could not process that image.'))),
			'image/jpeg',
			0.85
		)
	);
}
