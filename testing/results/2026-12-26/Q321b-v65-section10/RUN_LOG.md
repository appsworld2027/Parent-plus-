P324, run log, section 10, first run

Build under test: 23a9788c7 (v6/v65-build). Fictional data only; nothing hosted was contacted.
Local services as in Q321a, 305 SQL files. Fixtures 18090, real services 18092; for codes and the share sheet the same app under https://coach.example.test.
Pretended: the phone's share sheet, clipboard and new window; the server's own refusal in F1-02; text twice as big and the open keyboard (a window 300 lower).
npm run check, its parts side by side: 11,414 unit and 3,100 component tests passed, types and all other checks green; two component tests fail, also alone, and are the build's: V6OpeningAssistant.test.tsx (limits of S-40) and V6Personalise.test.tsx (each choice shows as chosen). test:v6 NOT RUN.
