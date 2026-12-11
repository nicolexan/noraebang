/**
 * The phone layout (bottom tab bar, mini player, menu button) applies to
 * narrow screens, and phones held sideways (short screens).
 * CSS uses the same query: @media (max-width: 720px), (max-height: 520px).
 */
import { MediaQuery } from 'svelte/reactivity';

export const PHONE_QUERY = '(max-width: 720px), (max-height: 520px)';
export const phone = new MediaQuery(PHONE_QUERY, false);
