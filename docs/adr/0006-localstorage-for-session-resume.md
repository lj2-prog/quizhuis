# localStorage for in-progress session persistence

Session resume is same-device only — a student pauses and continues on the same browser. Persisting in-progress Sessions to the cloud would require authentication (to match a resume to the right student) and real-time sync, adding significant complexity for no user-visible gain. localStorage persists across tab closes, browser restarts, and device sleeps without any network dependency.

**Behaviour on resume:** Any question whose timer was running when the browser was closed is marked as unanswered. The timer is not resumed — restarting a partially-elapsed timer would be complex and easy to game.
