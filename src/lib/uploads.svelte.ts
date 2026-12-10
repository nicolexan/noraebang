/**
 * Upload queue for the Upload page. It lives outside the page, so uploads keep going while
 * you browse the rest of the app.
 *
 * Each MP3 gets a presigned PUT from the API and goes straight to S3 (3 at a time, with
 * progress). The ingest Lambda then reads its tags; we poll the library until the new
 * track shows up, so the list can say "Added" with the real title.
 */
import { api } from './api';
import { library } from './library.svelte';

export type UploadStatus = 'queued' | 'uploading' | 'processing' | 'done' | 'error';

export type UploadItem = {
	key: number;
	file: File;
	name: string;
	size: number;
	status: UploadStatus;
	progress: number; // 0..1
	error?: string;
	trackId?: string;
	title?: string;
	uploadedAt?: number;
};

const MAX_BYTES = 300 * 1024 * 1024;
const CONCURRENCY = 3;
const POLL_MS = 4000;
const INDEX_TIMEOUT_MS = 2 * 60 * 1000;

export const isMp3 = (f: File) => f.name.toLowerCase().endsWith('.mp3');

/** PUT with upload progress (fetch can't report upload progress; XHR can). */
function put(url: string, headers: Record<string, string>, file: File, onProgress: (p: number) => void) {
	return new Promise<void>((resolve, reject) => {
		const xhr = new XMLHttpRequest();
		xhr.open('PUT', url);
		for (const [k, v] of Object.entries(headers)) xhr.setRequestHeader(k, v);
		xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
		xhr.onload = () =>
			xhr.status >= 200 && xhr.status < 300
				? resolve()
				: reject(new Error(`Upload failed (${xhr.status})`));
		xhr.onerror = () => reject(new Error('Network error. Check your connection.'));
		xhr.send(file);
	});
}

class Uploads {
	items = $state<UploadItem[]>([]);
	#nextKey = 1;
	#running = 0;
	#polling = false;

	active = $derived(this.items.some((i) => ['queued', 'uploading', 'processing'].includes(i.status)));
	counts = $derived({
		done: this.items.filter((i) => i.status === 'done').length,
		failed: this.items.filter((i) => i.status === 'error').length,
		total: this.items.length
	});

	constructor() {
		// Warn before closing the tab mid-upload.
		if (typeof window !== 'undefined') {
			window.addEventListener('beforeunload', (e) => {
				if (this.items.some((i) => i.status === 'queued' || i.status === 'uploading')) {
					e.preventDefault();
				}
			});
		}
	}

	add(files: File[]) {
		for (const file of files) {
			const item: UploadItem = {
				key: this.#nextKey++,
				file,
				name: file.name,
				size: file.size,
				status: 'queued',
				progress: 0
			};
			if (!isMp3(file)) Object.assign(item, { status: 'error', error: 'Not an MP3 file' });
			else if (file.size > MAX_BYTES) Object.assign(item, { status: 'error', error: 'Larger than 300 MB' });
			else if (file.size === 0) Object.assign(item, { status: 'error', error: 'Empty file' });
			this.items.push(item);
		}
		this.#pump();
	}

	retry(key: number) {
		const item = this.items.find((i) => i.key === key);
		if (!item || item.status !== 'error' || !isMp3(item.file)) return;
		Object.assign(item, { status: 'queued', progress: 0, error: undefined });
		this.#pump();
	}

	clearFinished() {
		this.items = this.items.filter((i) => i.status !== 'done' && i.status !== 'error');
	}

	#pump() {
		while (this.#running < CONCURRENCY) {
			const next = this.items.find((i) => i.status === 'queued');
			if (!next) break;
			this.#running++;
			next.status = 'uploading';
			void this.#upload(next).finally(() => {
				this.#running--;
				this.#pump();
			});
		}
	}

	async #upload(item: UploadItem) {
		try {
			const { uploads } = await api<{
				uploads: { trackId: string; uploadUrl: string; headers: Record<string, string> }[];
			}>('/uploads', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ files: [{ name: item.name, size: item.size }] })
			});
			const target = uploads[0];
			item.trackId = target.trackId;
			await put(target.uploadUrl, target.headers, item.file, (p) => (item.progress = p));
			item.progress = 1;
			item.status = 'processing';
			item.uploadedAt = Date.now();
			void this.#watchIndexing();
		} catch (err) {
			item.status = 'error';
			item.error = err instanceof Error ? err.message : 'Upload failed';
		}
	}

	/** Poll the library until each uploaded file has been indexed (or give up politely). */
	async #watchIndexing() {
		if (this.#polling) return;
		this.#polling = true;
		try {
			while (this.items.some((i) => i.status === 'processing')) {
				await new Promise((r) => setTimeout(r, POLL_MS));
				await library.load(true);
				const byId = new Map(library.tracks.map((t) => [t.id, t]));
				for (const item of this.items) {
					if (item.status !== 'processing') continue;
					const track = item.trackId ? byId.get(item.trackId) : undefined;
					if (track) {
						item.status = 'done';
						item.title = `${track.title} · ${track.artist}`;
					} else if (Date.now() - (item.uploadedAt ?? 0) > INDEX_TIMEOUT_MS) {
						item.status = 'done';
						item.title = 'Uploaded. It will appear in your library shortly.';
					}
				}
			}
		} finally {
			this.#polling = false;
		}
	}
}

export const uploads = new Uploads();

/** Collect files from a drop, descending into dropped folders (e.g. a whole album). */
export async function filesFromDrop(dt: DataTransfer): Promise<File[]> {
	const entries = [...dt.items]
		.map((item) => item.webkitGetAsEntry?.())
		.filter((e): e is FileSystemEntry => !!e);
	if (!entries.length) return [...dt.files];

	const out: File[] = [];
	const walk = async (entry: FileSystemEntry): Promise<void> => {
		if (entry.isFile) {
			out.push(await new Promise<File>((res, rej) => (entry as FileSystemFileEntry).file(res, rej)));
		} else if (entry.isDirectory) {
			const reader = (entry as FileSystemDirectoryEntry).createReader();
			// readEntries returns results in chunks; keep reading until it returns none.
			for (;;) {
				const batch = await new Promise<FileSystemEntry[]>((res, rej) => reader.readEntries(res, rej));
				if (!batch.length) break;
				for (const child of batch) await walk(child);
			}
		}
	};
	for (const entry of entries) await walk(entry);
	return out;
}
