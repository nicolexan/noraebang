// Public endpoints from the Cloud repo's Terraform outputs. None of these are secrets:
// they ship in the browser bundle and only work together with a Google sign-in on the allowlist.
export const config = {
	authDomain: 'https://auth.noraebang.nicolexan.com',
	clientId: '4ph1qiosraochi3kb563oln2vq',
	apiUrl: 'https://api.noraebang.nicolexan.com'
} as const;
