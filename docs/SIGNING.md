# Commit signing

Ledgink commits are signed so GitHub shows the Verified badge.

- Author and committer: `InamAliSher <106647993+InamAliSher@users.noreply.github.com>`
- Signing key: SSH key "Ledgink signing" on the InamAliSher GitHub account,
  fingerprint `SHA256:anEL410JNo9xIPJnlo7ulJKPzAfMwi96HBHyZ9KtOt8`
- The private key never leaves the maintainer's machine and is never
  committed or shared.

Contributors sign with their own SSH key. Example:

```sh
git -c gpg.format=ssh \
    -c user.signingkey=$HOME/.ssh/ledgink_signing_ed25519.pub \
    commit -S -m "..."
```

Check after pushing:

```sh
gh api repos/InamAliSher/ledgink/commits/<sha> \
  --jq .commit.verification
# expect: verified=true, reason=valid
```
