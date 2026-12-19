# English Club LIVE

Host-driven party apps for the English conversation club. The host's phone controls every player's phone in real time. Each session is its own build:

- **Session 3** (café): https://yvcdev.github.io/english-club/
- **Session 4** (Christmas at home): https://yvcdev.github.io/english-club/s4/ - Pass the Bomb, Yes/No Game, Fake or Fact, Worst Gift Ever, Speed Chat, Christmas Improv, secret missions all night, TV screen mode, automatic points in every activity and a final podium.

How it works:

- Open the page → **I'm the host** → show the QR (or open the TV link on a big screen).
- Players scan, type their name and level.
- Sync runs over a public MQTT broker (HiveMQ). Nothing is stored; **Tools → End session** wipes the room.
