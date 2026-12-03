
"use strict";


/* ========================================
   HELPERS
   Shared constants and reusable functions
======================================== */

// Available note categories
const CATS = [
    "Personal",
    "Goal",
    "Idea",
    "Thought",
    "Lesson",
    "Work",
    "Study"
];

// Local storage keys
const K = {
    notes: "notes",
    trash: "mercury_trash",
    drafts: "mercury_drafts"
};

// Time calculations
const DAY = 864e5;
const KEEP = 7 * DAY;

// Shortcut for selecting HTML elements
const $ = s => document.querySelector(s);

// Create an HTML element with optional class and text
const el = (t, c, x) => {
    const e = document.createElement(t);

    if (c) e.className = c;
    if (x != null) e.textContent = x;

    return e;
};

// Create a Lucide icon element
const ic = n => {
    const i = document.createElement("i");
    i.setAttribute("data-lucide", n);
    return i;
};

// Refresh Lucide icons
const icons = () => {
    if (window.lucide) lucide.createIcons();
};

// Generate a unique note ID
const newId = () =>
    Date.now() * 1000 + Math.floor(Math.random() * 1000);

// Format timestamps into readable dates
const fmt = ts =>
    new Date(ts).toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

// Load JSON data from local storage safely
const load = (k, f) => {
    try {
        const v = JSON.parse(localStorage.getItem(k));
        return v == null ? f : v;
    } catch {
        return f;
    }
};

// Save JSON data to local storage safely
const save = (k, v) => {
    try {
        localStorage.setItem(k, JSON.stringify(v));
        return true;
    } catch {
        toast("Could not save: storage is full or blocked");
        return false;
    }
};


/* ========================================
   DATA MANAGEMENT
   Loading, cleaning and migrating stored data
======================================== */

// Clean and normalize a note
// Keeps the existing note structure and supports older data
function clean(n) {
    if (!n || typeof n !== "object") return null;

    // Keep an existing ID or generate a new one
    const id =
        (typeof n.id === "number" || typeof n.id === "string")
        && n.id !== ""
            ? n.id
            : newId();

    // Clean title and description
    const title = String(
        n.title == null ? "" : n.title
    ).trim();

    const description = String(
        n.description == null ? "" : n.description
    );

    // Ignore completely empty notes
    if (!title && !description.trim()) return null;

    // Validate category
    const category =
        CATS.find(
            c => c.toLowerCase() === String(n.category).toLowerCase()
        ) || "Thought";

    // Preserve update date or use a fallback
    const updatedAt =
        Number(n.updatedAt) ||
        (
            typeof id === "number" && id > 1e12 && id < 1e14
                ? id
                : Date.now()
        );

    return {
        id,
        title,
        category,
        description,
        updatedAt
    };
}


// Load saved notes and remove invalid or duplicate entries
function loadNotes() {
    const raw = localStorage.getItem(K.notes);

    let arr = [];

    try {
        arr = JSON.parse(raw) || [];
    } catch {
        // Preserve corrupted data as a backup
        if (raw) {
            localStorage.setItem("notes_corrupt_backup", raw);
        }
    }

    // Ensure stored data is an array
    if (!Array.isArray(arr)) {
        localStorage.setItem("notes_corrupt_backup", raw);
        arr = [];
    }

    // Remove invalid notes and duplicate IDs
    const seen = new Set();

    return arr
        .map(clean)
        .filter(n => n && !seen.has(n.id) && seen.add(n.id));
}


// Load active notes
let notes = loadNotes();


// Load recycling bin
let trash = load(K.trash, []);

trash = Array.isArray(trash)
    ? trash
        .map(t => ({
            note: clean(t && t.note),
            deletedAt: Number(t && t.deletedAt)
        }))
        .filter(t => t.note && t.deletedAt)
    : [];


// Load unfinished drafts
let drafts = load(K.drafts, {});

if (!drafts || typeof drafts !== "object" || Array.isArray(drafts)) {
    drafts = {};
}


// Save active notes
const saveNotes = () => save(K.notes, notes);


// Automatically remove expired recycling bin entries
function purge() {
    const n = trash.length;

    trash = trash.filter(
        t => Date.now() - t.deletedAt < KEEP
    );

    if (n !== trash.length) {
        save(K.trash, trash);

        if (view === "trash") render();
    }
}


/* ========================================
   UI STATE
   Controls the current screen and filters
======================================== */

// Current category filter, search query and screen
let cat = "All";
let q = "";
let view = "home";
let selecting = false;

// Stores IDs of currently selected notes
const sel = new Set();


// Return notes matching the current filters
const visible = () =>
    notes
        .filter(n =>
            (cat === "All" || n.category === cat) &&
            (
                !q ||
                (n.title + " " + n.description)
                    .toLowerCase()
                    .includes(q)
            )
        )
        .sort((a, b) => b.updatedAt - a.updatedAt);


/* ========================================
   TOAST NOTIFICATIONS
   Temporary messages and optional actions
======================================== */

let toastT;


// Display a toast message
function toast(msg, act) {
    const t = $("#toast");

    t.replaceChildren(el("span", "", msg));

    // Add an optional action button
    if (act) {
        const b = el("button", "link", act.label);

        b.onclick = () => {
            act.fn();
            t.hidden = true;
        };

        t.append(b);
    }

    t.hidden = false;

    clearTimeout(toastT);

    // Keep actionable notifications visible longer
    toastT = setTimeout(
        () => t.hidden = true,
        act ? 6000 : 2600
    );
}


/* ========================================
   BOTTOM SHEET
   Reusable popup and confirmation interface
======================================== */

// Display a bottom sheet with content and actions
function sheet(title, body, actions) {
    const box = $("#sheet-box");

    box.replaceChildren(el("h2", "", title));

    // Add optional content
    [].concat(body || []).forEach(b => box.append(b));

    // Create the action buttons container
    const row = el("div", "sheet-actions");

    actions.forEach(a => {
        const b = el("button", "btn " + (a.cls || ""));

        // Add optional icon
        if (a.icon) b.append(ic(a.icon));

        b.append(el("span", "", a.label));

        b.onclick = () => {
            if (!a.keep) closeSheet();
            if (a.fn) a.fn();
        };

        row.append(b);
    });

    box.append(row);

    $("#sheet").hidden = false;

    icons();
}


// Close the bottom sheet
const closeSheet = () => {
    $("#sheet").hidden = true;
};


// Close sheet when the background is clicked
$("#sheet").addEventListener("click", e => {
    if (e.target.id === "sheet") closeSheet();
});


// Display a reusable confirmation popup
const confirmSheet = (title, text, label, fn) =>
    sheet(
        title,
        el("p", "", text),
        [
            {
                label,
                cls: "danger",
                icon: "trash-2",
                fn
            },
            {
                label: "Cancel"
            }
        ]
    );


/* ========================================
   MAIN RENDER
   Updates the interface based on app state
======================================== */

function render() {
    // Update the body mode for CSS navigation
    document.body.dataset.mode =
        selecting ? "select" : view;

    // Update selected note count
    $("#sel-count").textContent =
        sel.size + " selected";

    // Render the appropriate screen
    view === "trash"
        ? renderTrash()
        : renderHome();

    // Refresh icons
    icons();
}


// Display or hide an empty state
function setEmpty(box, icon, title, text) {
    if (!icon) {
        box.hidden = true;
        return;
    }

    box.replaceChildren(
        ic(icon),
        el("h2", "", title),
        el("p", "", text)
    );

    box.hidden = false;
}


/* ========================================
   CATEGORY FILTERS
   Generate the category filter buttons
======================================== */

function renderChips() {
    const box = $("#chips");

    box.replaceChildren();

    ["All", ...CATS].forEach(c => {
        const b = el(
            "button",
            c === cat ? "on" : "",
            c
        );

        // Change category when clicked
        b.onclick = () => {
            cat = c;
            render();
        };

        box.append(b);
    });
}


/* ========================================
   HOME SCREEN
   Displays notes, drafts and empty states
======================================== */

function renderHome() {
    renderChips();

    const list = $("#list");
    const v = visible();

    // Render filtered note cards
    list.replaceChildren(...v.map(card));


    // Determine which empty state to display
    if (!notes.length) {
        setEmpty(
            $("#empty"),
            "notebook-pen",
            "A fresh start",
            "Your workspace is empty. Tap New note and capture your first thought."
        );

    } else if (q && !v.length) {
        setEmpty(
            $("#empty"),
            "search-x",
            "Nothing found",
            "No notes match “" + q + "”. Try a different word."
        );

    } else if (!v.length) {
        setEmpty(
            $("#empty"),
            "folder-open",
            "No " + cat + " notes yet",
            "Open a note's menu and move one here."
        );

    } else {
        setEmpty($("#empty"));
    }


    // Display the unfinished draft banner
    const keys = Object.keys(drafts);
    const b = $("#draft-banner");

    if (keys.length && !selecting) {

        b.replaceChildren(
            el("span", "", "You have an unfinished draft.")
        );

        // Continue an existing draft
        const go = el("button", "btn primary", "Continue");

        go.onclick = () => continueDraft(keys[0]);


        // Discard an existing draft
        const no = el("button", "btn", "Discard");

        no.onclick = () => {
            delDraft(keys[0]);
            render();
        };

        b.append(go, no);
        b.hidden = false;

    } else {
        b.hidden = true;
    }
}


/* ========================================
   NOTE CARDS
   Build individual cards and their controls
======================================== */

function card(n) {
    const c = el(
        "article",
        "card cat-" + n.category.toLowerCase() +
        (sel.has(n.id) ? " sel" : "")
    );

    // Card top section
    const top = el("div", "card-top");

    top.append(el("span", "tag", n.category));


    // Display checkbox in selection mode
    if (selecting) {
        const k = el(
            "span",
            "check" + (sel.has(n.id) ? " on" : "")
        );

        k.append(ic("check"));
        top.append(k);

    } else {

        // Display the note actions menu
        const m = el("button", "icon-btn");

        m.setAttribute("aria-label", "Note actions");
        m.append(ic("ellipsis-vertical"));

        m.onclick = e => {
            e.stopPropagation();
            noteMenu(n);
        };

        top.append(m);
    }


    // Add note content and date
    c.append(
        top,
        el("h3", "", n.title || "Untitled"),
        el("p", "prev", n.description),
        el("time", "", "Updated " + fmt(n.updatedAt))
    );

    // Add touch and click interactions
    press(c, n);

    return c;
}


/* ========================================
   CARD INTERACTIONS
   Long press, selection and opening notes
======================================== */

function press(c, n) {
    let t, x, y, fired = false;

    const stop = () => clearTimeout(t);


    // Start tracking the pointer
    c.addEventListener("pointerdown", e => {
        fired = false;

        x = e.clientX;
        y = e.clientY;

        stop();

        // Open the note menu after a long press
        if (!selecting) {
            t = setTimeout(() => {
                fired = true;

                navigator.vibrate &&
                    navigator.vibrate(15);

                noteMenu(n);
            }, 500);
        }
    });


    // Cancel long press if the user moves
    c.addEventListener("pointermove", e => {
        if (
            Math.abs(e.clientX - x) > 8 ||
            Math.abs(e.clientY - y) > 8
        ) {
            stop();
        }
    });


    // Cancel long press when interaction ends
    ["pointerup", "pointercancel", "pointerleave"]
        .forEach(ev => c.addEventListener(ev, stop));


    // Disable the browser's default context menu
    c.addEventListener("contextmenu", e => {
        e.preventDefault();
    });


    // Handle normal card clicks
    c.addEventListener("click", () => {
        if (fired) {
            fired = false;
            return;
        }

        selecting
            ? toggleSel(n.id)
            : openEditor(n);
    });
}


/* ========================================
   RECYCLING BIN
   Display deleted notes and recovery options
======================================== */

function renderTrash() {
    const list = $("#trash-list");

    list.replaceChildren();


    // Generate a card for each deleted note
    trash.forEach(t => {
        const n = t.note;

        // Calculate remaining days before automatic deletion
        const left = Math.max(
            1,
            Math.ceil(
                (t.deletedAt + KEEP - Date.now()) / DAY
            )
        );

        const c = el(
            "article",
            "card cat-" + n.category.toLowerCase()
        );


        // Card category
        const top = el("div", "card-top");

        top.append(el("span", "tag", n.category));


        // Restore and permanently delete buttons
        const row = el("div", "row");


        // Restore note
        const r = el("button", "btn", "Restore");

        r.prepend(ic("undo-2"));

        r.onclick = () => restore([n.id]);


        // Permanently delete note
        const d = el("button", "btn danger", "Delete");

        d.prepend(ic("trash-2"));

        d.onclick = () =>
            confirmSheet(
                "Delete forever?",
                "This note will be permanently deleted. This cannot be undone.",
                "Delete permanently",
                () => {
                    trash = trash.filter(x => x !== t);

                    save(K.trash, trash);
                    render();
                }
            );


        row.append(r, d);


        // Add note information to the card
        c.append(
            top,
            el("h3", "", n.title || "Untitled"),
            el("p", "prev", n.description),

            el(
                "span",
                "meta",
                "Deleted automatically in " +
                left +
                (left === 1 ? " day" : " days")
            ),

            row
        );

        list.append(c);
    });


    // Display empty recycling bin message
    setEmpty(
        $("#trash-empty-state"),
        trash.length ? null : "trash-2",
        "Bin is empty",
        "Deleted notes show up here for 7 days."
    );

    $("#trash-empty").hidden = !trash.length;
}


/* ========================================
   MULTIPLE SELECTION
   Select, deselect and manage multiple notes
======================================== */

// Toggle the selection state of a note
function toggleSel(id) {
    sel.has(id)
        ? sel.delete(id)
        : sel.add(id);

    // Exit selection mode when nothing is selected
    if (!sel.size) selecting = false;

    render();
}


// Start selection mode
function startSel(id) {
    selecting = true;

    sel.clear();

    if (id != null) sel.add(id);

    render();
}


// Exit selection mode and clear selected IDs
function exitSel() {
    selecting = false;
    sel.clear();
}


// Cancel selection
$("#sel-cancel").onclick = () => {
    exitSel();
    render();
};


// Select or deselect all currently visible notes
$("#sel-all").onclick = () => {
    const v = visible();

    const all = v.every(n => sel.has(n.id));

    v.forEach(n =>
        all
            ? sel.delete(n.id)
            : sel.add(n.id)
    );

    render();
};


// Change category for selected notes
$("#sel-cat").onclick = () => pickCat([...sel]);


// Export selected notes
$("#sel-export").onclick = () =>
    exportNotes(
        notes.filter(n => sel.has(n.id)),
        "mercury-selected-" + dayStamp() + ".json"
    );


// Delete selected notes
$("#sel-del").onclick = () => deleteNotes([...sel]);


/* ========================================
   NOTE ACTIONS
   Menu, categorisation and deletion
======================================== */

// Display the actions available for one note
function noteMenu(n) {
    sheet(n.title || "Untitled", null, [

        {
            icon: "tag",
            label: "Categorise",
            fn: () => pickCat([n.id])
        },

        {
            icon: "download",
            label: "Export",
            fn: () => exportNotes(
                [n],
                "mercury-note-" + dayStamp() + ".json"
            )
        },

        {
            icon: "square-check",
            label: "Select",
            fn: () => startSel(n.id)
        },

        {
            icon: "trash-2",
            label: "Delete",
            cls: "danger",
            fn: () => deleteNotes([n.id])
        }

    ]);
}


// Display category choices
function pickCat(ids) {
    sheet(
        "Move to category",
        null,
        CATS.map(c => ({
            label: c,
            icon: "tag",
            fn: () => setCat(ids, c)
        }))
    );
}


// Update the category of selected notes
function setCat(ids, c) {
    const s = new Set(ids);

    notes = notes.map(n =>
        s.has(n.id)
            ? {
                ...n,
                category: c,
                updatedAt: Date.now()
            }
            : n
    );

    saveNotes();

    exitSel();
    render();

    toast("Moved to " + c);
}


// Delete one or multiple notes
function deleteNotes(ids) {
    if (ids.length > 1) {
        confirmSheet(
            "Delete " + ids.length + " notes?",
            "They will move to the recycling bin for 7 days.",
            "Move to bin",
            () => trashNotes(ids)
        );

    } else {
        trashNotes(ids);
    }
}


// Move notes into the recycling bin
function trashNotes(ids) {
    const s = new Set(ids);

    const gone = notes.filter(n => s.has(n.id));

    if (!gone.length) return;

    // Remove notes from active storage
    notes = notes.filter(n => !s.has(n.id));

    const at = Date.now();

    // Add deletion timestamps
    trash = gone
        .map(note => ({
            note,
            deletedAt: at
        }))
        .concat(trash);

    saveNotes();
    save(K.trash, trash);

    exitSel();
    render();


    // Display undo option
    toast(
        gone.length +
        (gone.length > 1 ? " notes" : " note") +
        " moved to bin",

        {
            label: "Undo",
            fn: () => restore(gone.map(n => n.id))
        }
    );
}


// Restore deleted notes
function restore(ids) {
    const s = new Set(ids);

    const back = trash.filter(
        t => s.has(t.note.id)
    );

    // Remove restored notes from the bin
    trash = trash.filter(
        t => !s.has(t.note.id)
    );


    // Return notes to active storage
    back.forEach(t => {
        const n = t.note;

        // Avoid duplicate IDs
        if (notes.some(x => x.id === n.id)) {
            n.id = newId();
        }

        notes.unshift(n);
    });


    saveNotes();
    save(K.trash, trash);

    render();

    toast(back.length + " restored");
}


// Empty the entire recycling bin
$("#trash-empty").onclick = () =>
    confirmSheet(
        "Empty the bin?",
        "All " + trash.length +
        " notes in the bin will be permanently deleted. This cannot be undone.",
        "Empty bin",
        () => {
            trash = [];

            save(K.trash, trash);
            render();
        }
    );


// Return to home screen from recycling bin
$("#trash-back").onclick = () => {
    view = "home";
    render();
};


/* ========================================
   EDITOR
   Note editing, saving and navigation
======================================== */

// Editor input elements
const T = $("#ed-title");
const B = $("#ed-body");


// Editor state and undo/redo history
const E = {
    id: null,

    base: {
        t: "",
        d: ""
    },

    hist: [],
    i: 0
};


// Editor timers
let snapT;
let draftT;


// Check whether the editor contains unsaved changes
const dirty = () =>
    T.value !== E.base.t ||
    B.value !== E.base.d;


// Generate a draft storage key
const dkey = () =>
    E.id == null ? "new" : String(E.id);


// Update editor status text
const setStatus = s => {
    $("#ed-status").textContent = s;
};


// Delete a stored draft
function delDraft(k) {
    delete drafts[k];
    save(K.drafts, drafts);
}


/* ========================================
   OPENING NOTES AND DRAFTS
======================================== */

// Open a note or start a new note
function openEditor(n) {
    const k = n ? String(n.id) : "new";
    const d = drafts[k];

    // Check whether an unfinished draft exists
    if (
        d &&
        (
            !n ||
            d.title !== n.title ||
            d.description !== n.description
        )
    ) {
        sheet(
            "Unfinished draft found",
            el("p", "", "You have unsaved writing for this note."),

            [
                {
                    label: "Continue writing",
                    cls: "primary",
                    icon: "pen-line",
                    fn: () => beginEdit(n, d)
                },

                {
                    label: "Discard draft",
                    icon: "trash-2",
                    fn: () => {
                        delDraft(k);
                        beginEdit(n);
                    }
                }
            ]
        );

    } else {
        beginEdit(n);
    }
}


// Continue an unfinished draft
function continueDraft(k) {
    if (k === "new") {
        return beginEdit(null, drafts[k]);
    }

    const n = notes.find(x => String(x.id) === k);

    if (n) {
        beginEdit(n, drafts[k]);

    } else {
        delDraft(k);
        render();
    }
}


// Initialize the editor with note or draft data
function beginEdit(n, d) {
    E.id = n ? n.id : null;

    E.base = {
        t: n ? n.title : "",
        d: n ? n.description : ""
    };

    // Populate editor inputs
    T.value = d ? d.title : E.base.t;
    B.value = d ? d.description : E.base.d;


    // Initialize undo/redo history
    E.hist = [
        {
            t: T.value,
            d: B.value
        }
    ];

    E.i = 0;


    // Show editor
    $("#editor").hidden = false;

    updUR();

    setStatus(
        d
            ? "Draft restored"
            : n
                ? "Saved"
                : "New note"
    );

    // Focus title for new notes
    if (!n) T.focus();
}


/* ========================================
   EDITOR INPUT HANDLING
   Track changes and automatically save drafts
======================================== */

// Handle editor input changes
function onEdit() {
    setStatus(
        dirty()
            ? "Unsaved changes"
            : "Saved"
    );

    // Schedule undo/redo snapshot
    clearTimeout(snapT);

    snapT = setTimeout(snap, 400);


    // Schedule automatic draft saving
    clearTimeout(draftT);

    draftT = setTimeout(saveDraft, 600);
}


// Save current editor content as a draft
function saveDraft() {
    const k = dkey();

    if (
        dirty() &&
        (T.value.trim() || B.value.trim())
    ) {
        drafts[k] = {
            title: T.value,
            description: B.value,
            at: Date.now()
        };

        save(K.drafts, drafts);

        setStatus("Draft saved");

    } else {
        delDraft(k);
        setStatus("Saved");
    }
}


/* ========================================
   UNDO AND REDO
   Maintain editor history
======================================== */

// Create a snapshot of the current editor content
function snap() {
    const c = {
        t: T.value,
        d: B.value
    };

    const h = E.hist[E.i];

    // Skip identical snapshots
    if (c.t === h.t && c.d === h.d) return;

    // Remove future history after a new change
    E.hist = E.hist.slice(0, E.i + 1);

    E.hist.push(c);

    // Limit history to 100 snapshots
    if (E.hist.length > 100) {
        E.hist.shift();
    }

    E.i = E.hist.length - 1;

    updUR();
}


// Update undo and redo button states
function updUR() {
    $("#ed-undo").disabled = E.i <= 0;

    $("#ed-redo").disabled =
        E.i >= E.hist.length - 1;
}


// Apply the current history snapshot
function applyHist() {
    const h = E.hist[E.i];

    T.value = h.t;
    B.value = h.d;

    updUR();
    onEdit();
}


// Undo the previous editor change
$("#ed-undo").onclick = () => {
    clearTimeout(snapT);

    snap();

    if (E.i > 0) {
        E.i--;
        applyHist();
    }
};


// Redo the next editor change
$("#ed-redo").onclick = () => {
    if (E.i < E.hist.length - 1) {
        E.i++;
        applyHist();
    }
};


// Clear editor content
$("#ed-clear").onclick = () => {
    T.value = "";
    B.value = "";

    snap();
    onEdit();

    T.focus();
};


// Listen for changes in editor inputs
T.addEventListener("input", onEdit);
B.addEventListener("input", onEdit);


// Move from title to body when Enter is pressed
T.addEventListener("keydown", e => {
    if (e.key === "Enter") {
        e.preventDefault();
        B.focus();
    }
});


/* ========================================
   SAVE EDITOR
   Create new notes or update existing ones
======================================== */

function saveEditor() {
    const t = T.value.trim();
    const d = B.value.trim();

    // Prevent completely empty notes
    if (!t && !d) {
        toast("Write something first");
        return;
    }

    const now = Date.now();

    // Find the existing note
    const i = E.id == null
        ? -1
        : notes.findIndex(n => n.id === E.id);


    // Update existing note
    if (i >= 0) {
        notes[i] = {
            ...notes[i],
            title: t,
            description: d,
            updatedAt: now
        };

    } else {

        // Create a new note
        notes.unshift({
            id: newId(),
            title: t,
            category: "Thought",
            description: d,
            updatedAt: now
        });
    }


    // Remove saved draft and persist changes
    clearTimeout(draftT);

    delDraft(dkey());

    if (saveNotes()) {
        closeEditor();
        render();

        toast("Note saved");
    }
}


/* ========================================
   CLOSE EDITOR
   Handle unsaved changes before closing
======================================== */

// Close the editor and reset its state
function closeEditor() {
    clearTimeout(snapT);
    clearTimeout(draftT);

    $("#editor").hidden = true;

    E.id = null;

    document.activeElement &&
        document.activeElement.blur();
}


// Decide what happens when the user exits
function tryClose() {
    // Close immediately when there are no changes
    if (!dirty()) {
        delDraft(dkey());

        closeEditor();
        render();

        return;
    }


    // Ask what to do with unsaved writing
    sheet(
        "Unsaved changes",
        el("p", "", "What should happen to your writing?"),

        [
            {
                label: "Save note",
                cls: "primary",
                icon: "check",
                fn: saveEditor
            },

            {
                label: "Keep as draft",
                icon: "file-clock",
                fn: () => {
                    saveDraft();
                    closeEditor();
                    render();
                }
            },

            {
                label: "Discard changes",
                cls: "danger",
                icon: "trash-2",
                fn: () => {
                    delDraft(dkey());

                    closeEditor();
                    render();
                }
            },

            {
                label: "Keep editing"
            }
        ]
    );
}


// Editor navigation buttons
$("#ed-save").onclick = saveEditor;
$("#ed-back").onclick = tryClose;


/* ========================================
   MOBILE KEYBOARD
   Adjust editor height when keyboard opens
======================================== */

function fitEditor() {
    if (window.visualViewport) {
        $("#editor").style.height =
            visualViewport.height + "px";
    }
}


// Listen for viewport changes
if (window.visualViewport) {
    visualViewport.addEventListener("resize", fitEditor);

    fitEditor();
}


/* ========================================
   IMPORT / EXPORT
   Backup and restore notes using JSON files
======================================== */

// Generate a date-based filename stamp
const dayStamp = () =>
    new Date().toISOString().slice(0, 10);


// Export notes into a JSON file
function exportNotes(list, name) {
    if (!list.length) {
        toast("Nothing to export");
        return;
    }

    // Prepare export data
    const data = {
        format: "mercury-notes",
        version: 1,
        exportedAt: new Date().toISOString(),

        notes: list.map(n => ({
            id: n.id,
            title: n.title,
            category: n.category,
            description: n.description,
            updatedAt: n.updatedAt
        }))
    };


    // Create a downloadable JSON file
    const a = el("a");

    a.href = URL.createObjectURL(
        new Blob(
            [JSON.stringify(data, null, 2)],
            { type: "application/json" }
        )
    );

    a.download = name;

    document.body.append(a);

    a.click();
    a.remove();


    // Release temporary file URL
    setTimeout(
        () => URL.revokeObjectURL(a.href),
        5000
    );


    exitSel();
    render();

    toast(
        "Exported " +
        list.length +
        (list.length > 1 ? " notes" : " note")
    );
}


// Import notes from a JSON file
async function importFile(f) {
    let data;

    // Read and parse the selected file
    try {
        data = JSON.parse(await f.text());

    } catch {
        toast("That file is not valid JSON");
        return;
    }


    // Support both raw arrays and Mercury export format
    const arr = Array.isArray(data)
        ? data
        : (
            data &&
            data.format === "mercury-notes" &&
            Array.isArray(data.notes)
                ? data.notes
                : null
        );

    if (!arr) {
        toast("This is not a Mercury notes file");
        return;
    }


    // Validate imported notes and remove duplicates
    const good = [];
    const seen = new Set();

    let bad = 0;

    arr.forEach(r => {
        const n = clean(r);

        if (!n || seen.has(n.id)) {
            bad++;

        } else {
            seen.add(n.id);
            good.push(n);
        }
    });


    // Separate new, identical and conflicting notes
    const fresh = [];
    const same = [];
    const diff = [];

    good.forEach(n => {
        const o = notes.find(x => x.id === n.id);

        if (!o) {
            fresh.push(n);

        } else if (
            o.title === n.title &&
            o.description === n.description &&
            o.category === n.category
        ) {
            same.push(n);

        } else {
            diff.push({ n, o });
        }
    });


    // Complete import and show summary
    const done = extra => {
        saveNotes();
        save(K.trash, trash);

        render();

        toast(
            "Imported " +
            (fresh.length + (extra || 0)) +
            ", skipped " +
            same.length +
            " duplicates" +
            (bad ? ", " + bad + " invalid" : "")
        );
    };


    // Import directly if there are no conflicts
    if (!diff.length) {
        notes = fresh.concat(notes);
        done();

        return;
    }


    // Ask how to handle notes with matching IDs
    sheet(
        diff.length +
        " note" +
        (diff.length > 1 ? "s" : "") +
        " already exist",

        el(
            "p",
            "",
            "Same ID, different content. " +
            fresh.length +
            " new notes are ready to import. What should happen with the conflicts?"
        ),

        [

            // Import conflicting notes as new copies
            {
                label: "Keep both (import copies)",
                cls: "primary",

                fn: () => {
                    notes = fresh.concat(notes);

                    diff.forEach(d =>
                        notes.unshift({
                            ...d.n,
                            id: newId()
                        })
                    );

                    done(diff.length);
                }
            },


            // Replace existing notes and move old versions to bin
            {
                label: "Replace mine (old copies go to bin)",

                fn: () => {
                    notes = fresh.concat(notes);

                    diff.forEach(d => {
                        trash.unshift({
                            note: d.o,
                            deletedAt: Date.now()
                        });

                        notes[
                            notes.findIndex(x => x.id === d.o.id)
                        ] = d.n;
                    });

                    done(diff.length);
                }
            },


            // Skip conflicting notes
            {
                label: "Skip the conflicts",

                fn: () => {
                    notes = fresh.concat(notes);
                    done();
                }
            },


            // Cancel the import operation
            {
                label: "Cancel import"
            }

        ]
    );
}


// Listen for imported files
$("#file").addEventListener("change", e => {
    const f = e.target.files[0];

    // Reset input so the same file can be selected again
    e.target.value = "";

    if (f) importFile(f);
});


/* ========================================
   SETTINGS
   App management and information
======================================== */

// Display the settings menu
function settings() {
    sheet("Mercury", null, [

        // Open recycling bin
        {
            icon: "trash-2",
            label: "Recycling bin (" + trash.length + ")",

            fn: () => {
                view = "trash";
                render();
            }
        },


        // Import notes
        {
            icon: "upload",
            label: "Import notes",

            fn: () => $("#file").click()
        },


        // Export all notes
        {
            icon: "download",
            label: "Export all notes",

            fn: () => exportNotes(
                notes,
                "mercury-all-" + dayStamp() + ".json"
            )
        },


        // Enter selection mode
        {
            icon: "square-check",
            label: "Select notes",

            fn: () =>
                notes.length
                    ? startSel()
                    : toast("No notes to select")
        },


        // Show storage information
        {
            icon: "info",
            label: "Storage & about",
            fn: info
        },


        // Delete all active notes
        {
            icon: "triangle-alert",
            label: "Delete all active notes",
            cls: "danger",

            fn: () =>
                notes.length
                    ? confirmSheet(
                        "Delete all " + notes.length + " notes?",
                        "They move to the recycling bin for 7 days.",
                        "Delete all",
                        () => trashNotes(notes.map(n => n.id))
                    )
                    : toast("No notes to delete")
        },


        // Clear all application data
        {
            icon: "eraser",
            label: "Clear app data",
            cls: "danger",
            fn: clearData
        }

    ]);
}


// Display storage usage and application information
function info() {
    const bytes = Object.values(K).reduce(
        (s, k) =>
            s + (localStorage.getItem(k) || "").length,
        0
    );

    sheet(
        "Storage & about",

        [
            el(
                "p",
                "",
                "Notes: " + notes.length +
                " · In bin: " + trash.length +
                " · Drafts: " + Object.keys(drafts).length
            ),

            el(
                "p",
                "",
                "Approx. size: " +
                (bytes / 1024).toFixed(1) +
                " KB of roughly 5 MB browser storage."
            ),

            el(
                "p",
                "",
                "Mercury by Spailã Soft. Everything is stored on this device only. Use Export to move notes between devices."
            )
        ],

        [
            {
                label: "Close"
            }
        ]
    );
}


/* ========================================
   CLEAR APP DATA
   Permanently erase all local application data
======================================== */

function clearData() {
    const inp = el("input");

    inp.placeholder = "Type DELETE";
    inp.autocomplete = "off";


    sheet(
        "Erase everything?",

        [
            el(
                "p",
                "",
                "This permanently deletes all notes, the bin and drafts from this device. Export first if you want a backup."
            ),

            inp
        ],

        [

            // Require confirmation before erasing data
            {
                label: "Erase everything",
                cls: "danger",
                keep: true,

                fn: () => {
                    if (inp.value.trim() !== "DELETE") {
                        toast("Type DELETE to confirm");
                        return;
                    }

                    // Remove all stored data
                    Object.values(K).forEach(
                        k => localStorage.removeItem(k)
                    );

                    notes = [];
                    trash = [];
                    drafts = {};

                    exitSel();

                    view = "home";

                    closeSheet();
                    render();

                    toast("All data erased");
                }
            },


            // Cancel deletion
            {
                label: "Cancel"
            }

        ]
    );
}


// Open settings
$("#btn-settings").onclick = settings;


/* ========================================
   QUICK CREATE
   Create notes through buttons and gestures
======================================== */

// Open a new note using the floating action button
$("#fab").onclick = () => openEditor(null);


// Swipe right on the welcome banner to create a note
(function swipe() {
    const w = $("#welcome");

    let x0, y0;


    // Record the starting touch position
    w.addEventListener(
        "touchstart",
        e => {
            x0 = e.touches[0].clientX;
            y0 = e.touches[0].clientY;
        },
        { passive: true }
    );


    // Check whether the user performed a right swipe
    w.addEventListener(
        "touchend",
        e => {
            const t = e.changedTouches[0];

            if (
                t.clientX - x0 > 90 &&
                Math.abs(t.clientY - y0) < 40
            ) {
                openEditor(null);
            }
        },
        { passive: true }
    );

})();


/* ========================================
   SEARCH
   Filter notes as the user types
======================================== */

$("#search").addEventListener("input", e => {
    q = e.target.value.toLowerCase().trim();

    render();
});


/* ========================================
   KEYBOARD SHORTCUTS
   Handle Escape key for closing interfaces
======================================== */

document.addEventListener("keydown", e => {
    if (e.key !== "Escape") return;

    // Close the currently active interface
    if (!$("#sheet").hidden) {
        closeSheet();

    } else if (!$("#editor").hidden) {
        tryClose();

    } else if (selecting) {
        exitSel();
        render();
    }
});


/* ========================================
   APP INITIALIZATION
   Start cleanup and render the application
======================================== */

// Remove expired recycling bin entries
purge();

// Check the recycling bin every hour
setInterval(purge, 36e5);

// Render the initial application screen
render();
