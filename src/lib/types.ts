export type Track = {
	id: string;
	title: string;
	artist: string;
	albumArtist?: string;
	album: string;
	genre: string;
	year?: number;
	trackNo?: number;
	discNo?: number;
	durationSec?: number;
	addedAt?: string;
	artUrl?: string;
};
