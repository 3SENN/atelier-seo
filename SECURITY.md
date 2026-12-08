# Security

Please report a security problem privately, through GitHub's
[private vulnerability reporting](https://github.com/3SENN/atelier-seo/security/advisories/new) on this repository,
not in a public issue. A problem in Atelier itself (the sandbox, permissions, keys, sign-ins) goes to
[Atelier's security policy](https://github.com/3SENN/atelier/security/policy).

## What the pack can and can't do

The pack runs inside Atelier's sandbox, and Atelier enforces what follows, not the pack:

- It reaches only the hosts in its manifest (DataForSEO or treg, Google's Search Console, Analytics and IndexNow
  APIs, OpenStreetMap tiles), plus websites the person allowed one at a time. Those requests carry no cookies or
  sign-ins, and never reach this computer or the local network.
- The DataForSEO key, treg token and Google tokens stay in Atelier (the system keychain). Atelier adds each to
  requests to its own hosts; the pack's code never sees them.
- What it finds stays in the pack's own storage on this computer, removed with the pack.
- Every permission is on the review card before the pack is added, and on the pack's page afterwards, where each can
  be taken back. An update that asks for more waits for the person's approval.

Things worth reporting include a way for content the pack reads (a crawled page, a DataForSEO answer, a model's text)
to run as code in the app, to reach a host the person didn't allow, or to spend money without the price being shown
first.
