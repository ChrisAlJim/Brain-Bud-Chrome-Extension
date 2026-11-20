import { OAuth2Client } from "google-auth-library";
import { config } from "../config/env.js";

export const oauthClient = new OAuth2Client(
  config.google.clientId,
  config.google.clientSecret,
  config.google.redirectUri
);

// Scopes:
//   openid / email / profile -> identity (the sub claim, email, name, picture)
//   youtube.readonly         -> read the user's OWN account, used LATER to let
//                               them pick from their uploads when closing the
//                               loop. Not exercised today, but requested now so
//                               we don't have to re-consent later.
// NOTE: we deliberately do NOT request the full "youtube" write scope —
// BrainBud never writes to YouTube, and the write scope triggers stricter
// Google verification and a scarier consent screen.
export const SCOPES = [
  "openid",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
  "https://www.googleapis.com/auth/youtube.readonly",
];

// Build the consent-screen URL we redirect the user to.
// `state` is an opaque value Google echoes back to our callback unchanged. We
// use it only to flag whether the login originated from the extension (so the
// callback knows to mint a JWT and bounce to the extension). It is NOT a
// redirect URL — the extension return URL is server-configured, so this can't
// be abused for an open redirect.
//
// access_type=offline + prompt=consent would yield a refresh token; we leave
// that off for now since today's flow never calls YouTube on the user's behalf
// in the background. Add it when you build the uploads-listing feature.
// access_type=offline + prompt=consent make Google return a REFRESH token,
// which we store to call the YouTube Data API later (listing the user's uploads
// when closing the loop). prompt=consent every login is the simplest way to be
// sure a refresh token comes back (e.g. after revocation); the cost is the
// consent screen each time. Optimize later by only forcing consent when we
// don't already have a token.
export function buildAuthUrl(state) {
  return oauthClient.generateAuthUrl({
    scope: SCOPES,
    include_granted_scopes: true,
    access_type: "offline",
    prompt: "consent",
    ...(state ? { state } : {}),
  });
}

// Exchange the ?code from the callback for tokens, then verify the id_token to
// extract trustworthy identity claims. Returns the user's profile.
export async function exchangeCodeForProfile(code) {
  const { tokens } = await oauthClient.getToken(code);

  const ticket = await oauthClient.verifyIdToken({
    idToken: tokens.id_token,
    audience: config.google.clientId,
  });
  const payload = ticket.getPayload();
  console.log(payload)
  return {
    googleId: payload.sub, // stable identity key
    email: payload.email,
    name: payload.name ?? null,
    picture: payload.picture ?? null,
    // Present when Google issues one (offline + consent). May be null on logins
    // where Google chooses not to re-issue; the caller keeps any existing token.
    refreshToken: tokens.refresh_token ?? null,
  };
}
