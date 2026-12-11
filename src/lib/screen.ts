/**
 * The phone layout (bottom tab bar, mini player, menu button) applies up to this width.
 * CSS uses the same number: @media (max-width: 720px).
 */
import { MediaQuery } from 'svelte/reactivity';

export const PHONE_QUERY = '(max-width: 720px)';
export const phone = new MediaQuery(PHONE_QUERY, false);
