# Portal: signals on the phone and one thing at a time

- **What:** a count on the bell, on "Vandaag" and on the app icon; an opt-in phone notification; a full-screen "Vandaag" that shows one item at a time with undo.
- **Decision:** Arthur asked for phone signals on 2 January 2027. This replaces the "no push" rule of 12 November 2026.
- **Source:** only what the customer recorded: tasks that are due, changes waiting for approval, a review date that has passed, and limits they set themselves.
- **Sending:** at most once a day at eight Dutch time, from the existing heartbeat. A failure there never fails the heartbeat.
- **Privacy:** the lock screen shows a count, never names, amounts or subjects. Messages are encrypted for the device. Only browser push services are accepted as a destination.
- **Keys:** the server creates its own signing key once and keeps it in the private `portal-phone-signals` store. Deleting that key means customers have to switch notifications on again.
- **Fixed:** the bell showed sample activity to signed-in customers.
- **Fixed:** the first tap on a folded row did nothing (introduced in #6819, found by the live readback). Three live checks now follow the shared back button and the folded model list.
- **iPhone:** works after adding the portal to the home screen (iOS 16.4 or later). The portal explains this.
- **Open:** delivery to a real phone.
