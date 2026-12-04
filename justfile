pliable := env("PLIABLE_CHECKOUT", "../Pliable")

# Capture the sample scenario from the Pliable checkout next to this folder.
run: (capture "pushpull")

# Capture scenarios (all when none is named): just capture pushpull --label before --formats gif,mp4
capture *args:
    node src/cli.ts capture --pliable {{pliable}} {{args}}

# Publish captured files: just publish --to pr/123 out/latest/push-pull.gif   (add --push to push)
publish *args:
    node src/cli.ts publish {{args}}

# Print the markdown for files that are already published.
url *paths:
    node src/cli.ts url {{paths}}

test:
    node --test "tests/*.test.ts"
