// F.I.S.H. routes and append-only guards (experiment 233, spike 3). The functions are in fish_lib.js.

routerAdd("POST", "/api/fish/missions", (e) => require(`${__hooks}/fish_lib.js`).createMission(e));
routerAdd("POST", "/api/fish/missions/{id}/start", (e) => require(`${__hooks}/fish_lib.js`).startMission(e));
routerAdd("POST", "/api/fish/missions/{id}/moves", (e) => require(`${__hooks}/fish_lib.js`).submitMove(e));
routerAdd("POST", "/api/fish/missions/{id}/end-turn", (e) => require(`${__hooks}/fish_lib.js`).endTurn(e));
routerAdd("POST", "/api/fish/missions/{id}/seats", (e) => require(`${__hooks}/fish_lib.js`).createSeat(e));
routerAdd("POST", "/api/fish/missions/{id}/messages", (e) => require(`${__hooks}/fish_lib.js`).postMessage(e));
routerAdd("POST", "/api/fish/join", (e) => require(`${__hooks}/fish_lib.js`).join(e));

// The SQL's refuse_change triggers: no update or delete of an append-only row, by anyone, through any path that
// saves a record (the API, the dashboard, a hook). onRecordUpdate/onRecordDelete are model-level hooks, so they fire
// for superusers too.
onRecordUpdate((e) => {
  throw new ForbiddenError(e.record.collection().name + " is append-only: update refused");
}, "turn", "turn_end", "release", "move", "resolution", "message");

onRecordDelete((e) => {
  throw new ForbiddenError(e.record.collection().name + " is append-only: delete refused");
}, "turn", "turn_end", "release", "move", "resolution", "message");
