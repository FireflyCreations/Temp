# Buttercup

A home automation dashboard that runs on a computer in your home. It has no
subscription, no account and no packages to install.

- **Home**: a floor plan that lights up with your lamps, room controls, scenes with undo
- **Climate**: thermostats, sensors, 24-hour chart
- **Energy**: use, cost and solar by hour, day and room
- **Security**: locks, sensors, cameras, a home/away alarm with PIN, activity log
- **Routines**: run at a time, at sunrise or sunset, or when a device changes
- **Devices**: search, rename, move between rooms

## Start it

**Windows:** double-click `Start Buttercup.cmd`. It offers to install Node.js (free) if you
don't have it, and to start by itself when you sign in. If Windows shows "Windows protected
your PC", choose More info, then Run anyway. If the firewall asks, allow private networks.

**Mac or Linux:** install [Node.js 22 or newer](https://nodejs.org) (free) and run `npm start`.

Open http://localhost:8420. You get a sample house until you connect something.
Routines run only while the program is running, so use a computer that stays on.

## Connect your real home

Open **Devices > Connections**. The sample house gives way to your own devices.

| You have | Do this | Cost |
|---|---|---|
| Google and Nest speakers, Chromecast, Roku, Sonos, Philips Hue, many TP-Link Kasa devices, Shelly, WLED | Choose **Search my Wi-Fi**. For Hue, press the button on the bridge when asked. | Free |
| Govee | In the Govee Home app: Settings > Apply for API Key. Paste the key. | Free |
| Most other brands | Install [Home Assistant](https://www.home-assistant.io/installation/), add your devices there, then paste its address and a long-lived access token. | Free software |
| Alexa, Google Home, Apple Home | These don't let other dashboards control their devices. Add the devices to Home Assistant by brand, or share them by Matter. | Free software |
| SmartThings | Its API has needed a paid plan since December 2026, through Home Assistant too. Matter devices can be shared from the SmartThings app to Home Assistant instead. Zigbee and Z-Wave devices need a USB radio. | Free for Matter |

Govee allows about 10,000 requests a day and announces nothing, so changes made
elsewhere can take from 30 seconds to a few minutes to show. Home Assistant
changes show at once. Groups made in the Govee app are left out: use scenes here.

The Wi-Fi search only sees the network this computer is on, not a guest network. Newer
Kasa and all Tapo devices use a locked protocol and won't show up. Speakers can be paused,
skipped and turned up or down, but music has to be started from its own app.

## Use it from your phone

Copy `.env.example` to `.env`, set `HOST=0.0.0.0` and a `BUTTERCUP_PASSWORD`, restart,
then open `http://<computer's address>:8420` on your home Wi-Fi. This is plain HTTP:
keep it on your own network and don't forward the port to the internet.

## Good to know

- The alarm warns on the dashboard only. It is not a monitored security or fire system.
- Choices, keys and the PIN are stored unencrypted in `data/`, so anyone who can
  open your user account's files can read them. Git ignores that folder.
- Energy history starts when you connect, and needs devices that report power.

## Working on it

`public/engine.js` holds the rules (devices, scenes, routines, alarm, energy) and runs in
both Node and the browser. `lib/` has one driver per service. `server.js` serves the page
and stores data. `npm test` runs everything against stand-in services.
