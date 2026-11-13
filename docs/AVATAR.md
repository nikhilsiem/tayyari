# Hosted avatar (Simli): owner setup

The app has two avatars. The free **canvas avatar** (the photo with moving lips and eyes) is the default and always the fallback. The **hosted avatar** is a real-time video model that drives lips, blinks and gaze from Vigya's voice. It bills per connected minute, so each student has a monthly cap.

## Turn it on
1. Create an account at simli.com (there is a free tier; check the current price on their page: about $0.05 per minute pay-as-you-go was the figure we found, unverified).
2. Upload `public/avatar/vigya.jpg` as a custom face and copy its **face id**.
3. In Vercel add `SIMLI_API_KEY` and `SIMLI_FACE_ID` (the key never reaches the browser), then `NEXT_PUBLIC_AVATAR=simli`. Redeploy.
4. Open the Live call with a pilot code. If the hosted avatar cannot connect, the cap is used up, or the key is missing, the call continues with the canvas avatar.

## Cost control
- A session ends after the call or after about 45 seconds with no audio, and one session never runs longer than 10 minutes.
- Each student gets `monthly_avatar_min` minutes (default 10). 30 students at 10 minutes is 300 minutes a month, about $15 at the pay-as-you-go figure above.
- `/admin` shows avatar minutes per student.

## Not verified
The Simli network calls were never run (no key was available); they follow the `simli-client` 3.2.0 package and are covered by tests with a fake client. Test one real call before the pilot.
