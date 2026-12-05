<p align="center">
  <img src="assets/pi-gotify-logo.png" alt="Pi Gotify logo" width="160">
</p>

<h1 align="center">pi-gotify</h1>

<div align="center">

**Version:** 0.1.5

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Requires Pi 1.8.0 or later](https://img.shields.io/badge/Pi-1.8.0%2B-2563eb)
![Gotify priority 6](https://img.shields.io/badge/Gotify-priority%206-2e7d32)

</div>

> Get a **Gotify notification** when Pi has an update or needs an answer.

## 📖 Description

Pi Gotify sends one alert when Pi finishes the interaction, even if the result is partial or unsuccessful. It also sends an immediate alert when the interactive `pi-plan` question dialog is requested. Questions written directly in chat produce only the regular final-status alert.

All notifications have **priority 6**. They are generic reminders and do not contain conversation text or project paths. Delivery is best effort and is not retried.

## ✅ Requirements

- **Pi 1.8.0 or later**
- A **Gotify application** with an application token
- **`pi-plan`** if you want structured question alerts

## 📦 Installation

Install directly from GitHub:

```sh
pi install git:github.com/fredjunior54/pi-gotify
```

To try it for one run without saving it to your settings, use `pi -e git:github.com/fredjunior54/pi-gotify`.

## ⚙️ Configuration

Add this property at the top level of the global `~/.pi/agent/settings.json` (or the global settings file in the active Pi profile):

```json
"piGotify": {
  "url": "https://gotify.example.com",
  "appToken": "<application-token>"
}
```

Use the **base URL**, without `/message`. A trailing slash is optional, and reverse proxy prefixes such as `/gotify/` are preserved. The token is stored as plain text in this file; do not publish it. Project settings cannot override either value. Reload Pi after editing the file.

## ▶️ Usage

Ask Pi to perform a task. When it finishes, look for **Pi has an update** in Gotify. If Pi opens a structured question, look for **Pi needs an answer** while it waits, then answer in Pi. Completing the interaction generates a separate final-status alert.

## 🛠️ Maintenance

Run `node --test` to verify the extension without a live Gotify server. Run `bash -n scripts/bump-version.sh` to check the version script.

After a source or documentation change, run `./scripts/bump-version.sh` once to increment the patch in `package.json` and synchronize the version above. Only the repository owner changes major or minor versions.
