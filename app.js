/* =====================================================
   OQAVIRA SAVED ITEMS + RECENTLY VIEWED
   Stored on the user's own device (localStorage).
   Loaded before share-kit.js and app.js.
===================================================== */

(function () {

    const SAVED_KEY = "oq_saved_v1";
    const RECENT_KEY = "oq_recent_v1";
    const MAX_RECENT = 12;
    const MAX_SAVED = 200;

    function read(key) {
        try {
            const value = JSON.parse(localStorage.getItem(key));
            return Array.isArray(value) ? value : [];
        } catch (error) {
            return [];
        }
    }

    function write(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            /* storage full or blocked: ignore */
        }
    }

    function same(a, b) {
        return a.kind === b.kind && String(a.id) === String(b.id);
    }

    function changed() {
        window.dispatchEvent(new CustomEvent("oq:saved-changed"));
    }

    function joinParts(parts, separator) {
        return parts.filter(Boolean).join(separator);
    }

    /* Turns a service, job or business row into a small saved entry */
    function describe(kind, item) {

        item = item || {};

        if (kind === "job") {
            return {
                kind: "job",
                id: item.id,
                title: item.title || "Job",
                sub: joinParts([item.location, item.job_type
                    ? String(item.job_type).replace(/_/g, " ") : ""], " · "),
                data: { title: item.title, location: item.location }
            };
        }

        if (kind === "business") {
            return {
                kind: "business",
                id: item.id,
                title: item.name || "Business",
                sub: joinParts([item.category, item.city], " · "),
                data: {
                    name: item.name,
                    category: item.category,
                    city: item.city,
                    state: item.state,
                    phone: item.phone
                }
            };
        }

        return {
            kind: "service",
            id: item.id,
            title: item.title || "Service",
            sub: joinParts([
                joinParts([item.city, item.state], ", "),
                item.price != null && item.price !== ""
                    ? "₦" + Number(item.price).toLocaleString("en-NG") : ""
            ], " · "),
            data: {
                title: item.title,
                city: item.city,
                state: item.state
            }
        };
    }

    const api = {

        describe: describe,

        list: function () {
            return read(SAVED_KEY);
        },

        isSaved: function (kind, id) {
            const probe = { kind: kind, id: id };
            return read(SAVED_KEY).some(entry => same(entry, probe));
        },

        /* returns true when the item is now saved */
        toggle: function (entry) {

            if (!entry || entry.id == null) return false;

            let saved = read(SAVED_KEY);
            const exists = saved.some(item => same(item, entry));

            if (exists) {
                saved = saved.filter(item => !same(item, entry));
            } else {
                saved.unshift(Object.assign({}, entry, { savedAt: Date.now() }));
                saved = saved.slice(0, MAX_SAVED);
            }

            write(SAVED_KEY, saved);
            changed();
            return !exists;
        },

        remove: function (kind, id) {
            const probe = { kind: kind, id: id };
            write(SAVED_KEY, read(SAVED_KEY).filter(item => !same(item, probe)));
            changed();
        },

        recent: function () {
            return read(RECENT_KEY);
        },

        addRecent: function (entry) {

            if (!entry || entry.id == null) return;

            const list = read(RECENT_KEY).filter(item => !same(item, entry));
            list.unshift(Object.assign({}, entry, { viewedAt: Date.now() }));
            write(RECENT_KEY, list.slice(0, MAX_RECENT));
            changed();
        },

        clearRecent: function () {
            write(RECENT_KEY, []);
            changed();
        }
    };

    window.OqSaved = api;

    /* After app.js has loaded, record what people open */
    document.addEventListener("DOMContentLoaded", function () {

        function wrap(name, kind) {

            const original = window[name];
            if (typeof original !== "function") return;

            window[name] = function (item) {
                try {
                    api.addRecent(describe(kind, item));
                } catch (error) { /* never block the real action */ }
                return original.apply(this, arguments);
            };
        }

        wrap("openBusinessDetails", "business");
        wrap("openBookingForm", "service");

        /* job cards open their details when clicked */
        document.addEventListener("click", function (event) {

            const card = event.target.closest && event.target.closest(".job-card");
            if (!card || event.target.closest("button")) return;

            const bar = card.querySelector(".oq-share-bar");
            if (bar && bar._oqEntry) api.addRecent(bar._oqEntry);
        });
    });

})();

;
/* =====================================================
   OQAVIRA SHARE KIT
   Share / WhatsApp / Call buttons for listing cards.
   Needs no backend. Loaded before app.js.
===================================================== */

(function () {

    const SITE_NAME = "OQAVIRA";

    /* ---------- helpers ---------- */

    function siteLink() {
        // Works when the site is hosted. Falls back to the page address.
        return window.location.origin && window.location.origin !== "null"
            ? window.location.origin + window.location.pathname
            : window.location.href.split("#")[0];
    }

    // Nigerian numbers: 0803... -> 234803..., +234... -> 234...
    function cleanPhone(raw) {
        let digits = String(raw || "").replace(/[^\d]/g, "");
        if (!digits) return "";
        if (digits.startsWith("00")) digits = digits.slice(2);
        if (digits.startsWith("0")) digits = "234" + digits.slice(1);
        return digits;
    }

    function showShareToast(message) {
        let toast = document.getElementById("oqShareToast");

        if (!toast) {
            toast = document.createElement("div");
            toast.id = "oqShareToast";
            toast.setAttribute("role", "status");
            toast.setAttribute("aria-live", "polite");
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.classList.add("show");

        clearTimeout(toast._timer);
        toast._timer = setTimeout(function () {
            toast.classList.remove("show");
        }, 2400);
    }

    async function copyText(text) {
        try {
            await navigator.clipboard.writeText(text);
            return true;
        } catch (error) {
            try {
                const box = document.createElement("textarea");
                box.value = text;
                box.style.position = "fixed";
                box.style.opacity = "0";
                document.body.appendChild(box);
                box.select();
                const ok = document.execCommand("copy");
                box.remove();
                return ok;
            } catch (err) {
                return false;
            }
        }
    }

    function buildMessage(kind, item) {

        const place = function (a, b) {
            return [a, b].filter(Boolean).join(", ");
        };

        let line = "";

        if (kind === "job") {
            line = "Job: " + (item.title || "Opportunity") +
                (item.location ? " — " + item.location : "");
        } else if (kind === "business") {
            line = (item.name || "Business") +
                (item.category ? " (" + item.category + ")" : "") +
                (place(item.city, item.state)
                    ? " — " + place(item.city, item.state) : "");
        } else {
            line = "Service: " + (item.title || "Service") +
                (place(item.city, item.state)
                    ? " — " + place(item.city, item.state) : "");
        }

        return line + "\nFound on " + SITE_NAME + ":";
    }

    /* ---------- actions ---------- */

    async function shareListing(kind, item) {

        const text = buildMessage(kind, item);
        const url = siteLink();

        if (navigator.share) {
            try {
                await navigator.share({
                    title: SITE_NAME,
                    text: text,
                    url: url
                });
                return;
            } catch (error) {
                if (error && error.name === "AbortError") return;
            }
        }

        // Fallback: open WhatsApp share; if blocked, copy the text
        const waLink = "https://wa.me/?text=" +
            encodeURIComponent(text + "\n" + url);

        const opened = window.open(waLink, "_blank", "noopener");

        if (!opened) {
            const copied = await copyText(text + "\n" + url);
            showShareToast(copied ? "Link copied" : "Could not share");
        }
    }

    function whatsappBusiness(item) {

        const phone = cleanPhone(item.phone);

        if (!phone) {
            showShareToast("No phone number listed");
            return;
        }

        const message = "Hello " + (item.name || "") +
            ", I found your business on " + SITE_NAME + ".";

        window.open(
            "https://wa.me/" + phone + "?text=" + encodeURIComponent(message),
            "_blank",
            "noopener"
        );
    }

    function callBusiness(item) {

        const phone = cleanPhone(item.phone);

        if (!phone) {
            showShareToast("No phone number listed");
            return;
        }

        window.location.href = "tel:+" + phone;
    }

    /* ---------- public builder ---------- */

    function makeButton(label, className, handler) {

        const button = document.createElement("button");
        button.type = "button";
        button.className = "oq-share-btn " + className;
        button.textContent = label;

        button.addEventListener("click", function (event) {
            // Job cards open their details when clicked
            event.stopPropagation();
            handler();
        });

        return button;
    }

    /* Heart button: saves the listing on this device */
    function makeSaveButton(entry) {

        const button = document.createElement("button");
        button.type = "button";
        button.className = "oq-share-btn oq-share-save";

        function paint() {
            const saved = window.OqSaved.isSaved(entry.kind, entry.id);
            button.textContent = saved ? "♥ Saved" : "♡ Save";
            button.classList.toggle("is-saved", saved);
            button.setAttribute("aria-pressed", String(saved));
        }

        button.addEventListener("click", function (event) {
            event.stopPropagation();
            const nowSaved = window.OqSaved.toggle(entry);
            paint();
            showShareToast(nowSaved ? "Saved to your list" : "Removed from saved");
        });

        window.addEventListener("oq:saved-changed", paint);
        paint();

        return button;
    }

    // kind: "service" | "job" | "business"
    window.makeShareBar = function (kind, item) {

        const bar = document.createElement("div");
        bar.className = "oq-share-bar";

        /* star rating of a service (filled in by the reviews module) */
        if (kind === "service" && item && item.id != null) {
            const stars = document.createElement("span");
            stars.className = "oq-rating hidden";
            bar.appendChild(stars);
            if (window.OqRatings) window.OqRatings.request(item.id, stars);
        }

        if (window.OqSaved && item && item.id != null) {
            const entry = window.OqSaved.describe(kind, item);
            bar._oqEntry = entry;
            bar.appendChild(makeSaveButton(entry));
        }

        const ownerId = item && (item.provider_id || item.employer_id || item.owner_id || item.user_id);

        /* Message the owner inside OQAVIRA */
        if (ownerId) {
            bar.appendChild(
                makeButton("💬 Message", "oq-share-msg", function () {
                    window.oqMessageUser(
                        ownerId,
                        (kind === "business" && (item.business_name || item.name)) || ""
                    );
                })
            );
        }

        bar.appendChild(
            makeButton("Share", "oq-share-main", function () {
                shareListing(kind, item);
            })
        );

        // Only businesses expose a phone number
        if (kind === "business" && cleanPhone(item.phone)) {

            bar.appendChild(
                makeButton("Call", "oq-share-call", function () {
                    callBusiness(item);
                })
            );
        }

        return bar;
    };

    /* Start (or reopen) a private chat inside OQAVIRA */
    window.oqMessageUser = async function (userId, name) {

        try {
            const auth = await supabaseClient.auth.getUser();
            const me = auth && auth.data && auth.data.user;

            if (!me) { showShareToast("Please log in to send a message"); return; }
            if (!userId) { showShareToast("This person cannot be messaged"); return; }
            if (me.id === userId) { showShareToast("This is your own listing"); return; }

            try {
                const allowed = await supabaseClient.rpc("can_message_user", { p_user_id: userId });
                if (!allowed.error && allowed.data === "i_blocked") {
                    showShareToast("You blocked this person. Unblock them first to send a message.");
                    return;
                }
                if (!allowed.error && allowed.data === "unavailable") {
                    showShareToast("This person cannot be messaged right now.");
                    return;
                }
            } catch (ignore) { /* safety SQL not run yet: carry on */ }

            let displayName = String(name || "").trim();

            if (!displayName) {
                try {
                    const prof = await supabaseClient.rpc("get_public_profiles", { p_user_id: userId });
                    const row = Array.isArray(prof.data) ? prof.data[0] : prof.data;
                    if (row) {
                        displayName = ((row.first_name || "") + " " + (row.last_name || "")).trim() ||
                            row.display_name || "";
                    }
                } catch (ignore) { /* name is optional */ }
            }

            const result = await supabaseClient.rpc("create_private_conversation", { p_recipient_id: userId });

            if (result.error) throw result.error;
            if (!result.data) throw new Error("Conversation could not be created.");

            const section = document.getElementById("messagesSection");
            const openBtn = document.getElementById("openMessagesBtn");

            if (section && section.classList.contains("hidden") && openBtn) openBtn.click();

            if (typeof loadConversations === "function") await loadConversations();

            openPrivateChat(result.data, displayName || "OQAVIRA User", userId);

        } catch (error) {
            console.error("Message error:", error);
            showShareToast("Could not open the chat. Try again.");
        }
    };

    /* helpers for the other OQAVIRA tools */
    window.OqToast = showShareToast;
    window.OqShare = {
        share: shareListing,
        whatsapp: whatsappBusiness,
        call: callBusiness,
        cleanPhone: cleanPhone,
        copy: copyText,
        link: siteLink
    };

})();

;

/* =====================================================
   OQAVIRA
   COMPLETE JAVASCRIPT APPLICATION
   Supabase Authentication + User Profiles
===================================================== */


/* =====================================================
   1. SUPABASE CONFIGURATION
===================================================== */

const SUPABASE_URL = "https://lvkgnblykwgibfxaumip.supabase.co";

const SUPABASE_KEY ="sb_publishable_IczY73HezbK0Xa3ewZFiPQ__ZuHoEWS"

if (!window.supabase) {
    throw new Error(
        "Supabase library not found. Check your HTML script imports."
    );
}

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

const PROFILE_BUCKET = "profile-photos";

const DEFAULT_PROFILE_IMAGE =
    "https://placehold.co/150x150?text=Profile";


/* =====================================================
   2. HTML ELEMENT REFERENCES
===================================================== */

const getElement = (id) => document.getElementById(id);

const publicWebsite = getElement("publicWebsite");
const dashboard = getElement("dashboard");


const roleCard = getElement("roleCard");
const roleForm = getElement("roleForm");

const registerCard = getElement("registerCard");
const loginCard = getElement("loginCard");
const forgotCard = getElement("forgotCard");
const newPasswordCard = getElement("newPasswordCard");
const verifyCard = getElement("verifyCard");

/* Nigerian mobile number -> +2348031234567 (or null when it is not a real-looking number) */
window.oqNormalizePhone = function (raw) {
    let d = String(raw || "").replace(/\D/g, "");
    if (d.length === 13 && d.startsWith("234")) { /* already full */ }
    else if (d.length === 11 && d.startsWith("0")) d = "234" + d.slice(1);
    else if (d.length === 10) d = "234" + d;
    else return null;
    return /^234[789]\d{9}$/.test(d) ? "+" + d : null;
};

let currentUserForRoles = null;
let selectedRoles = [];








const registerForm = getElement("registerForm");
const loginForm = getElement("loginForm");
const forgotForm = getElement("forgotForm");
const newPasswordForm = getElement("newPasswordForm");

const authMessage = getElement("authMessage");

const dashboardFirstName = getElement("dashboardFirstName");

const openProfileBtn = getElement("openProfileBtn");
const closeProfileBtn = getElement("closeProfileBtn");
const loginNavBtn = getElement("loginNavBtn");
const registerNavBtn = getElement("registerNavBtn");
const headerProfileImage = getElement("headerProfileImage");

const profilePanel = getElement("profilePanel");
const profileForm = getElement("profileForm");

const profileImage = getElement("profileImage");
const profilePictureInput = getElement("profilePictureInput");

const profileMessage = getElement("profileMessage");
const saveProfileBtn = getElement("saveProfileBtn");

const profileFirstName = getElement("profileFirstName");
const profileLastName = getElement("profileLastName");
const profileEmail = getElement("profileEmail");

const dashboardProfileImage =
    getElement("dashboardProfileImage");

const communityComposerAvatar =
    getElement("communityComposerAvatar");

const communityComposerName =
    getElement("communityComposerName");

let selectedProfilePicture = null;


/* =====================================================
   3. GENERAL MESSAGE FUNCTIONS
===================================================== */

function showMessage(message, type = "success") {

    if (!authMessage) return;

    authMessage.textContent = message;

    authMessage.classList.remove("hidden", "error");

    if (type === "error") {
        authMessage.classList.add("error");
    }
}

function hideMessage() {

    if (!authMessage) return;

    authMessage.textContent = "";

    authMessage.classList.add("hidden");

    authMessage.classList.remove("error");
}


/* =====================================================
   4. AUTHENTICATION FORM NAVIGATION
===================================================== */

function showAuthCard(card) {

    if (!card) return;

    
      [
    roleCard,
    registerCard,
    loginCard,
    forgotCard,
    newPasswordCard,
    verifyCard

    ].forEach(item => {

        if (item) {
            item.classList.add("hidden");
        }

    });

    card.classList.remove("hidden");

    hideMessage();

    const authentication = getElement("authentication");

    if (authentication) {

        authentication.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    }
}


function addClickListener(id, callback) {

    const element = getElement(id);

    if (element) {
        element.addEventListener("click", callback);
    }

}








async function saveUserRoles(user, roleNames) {

    if (!user) {
        throw new Error("User account not found.");
    }

    if (!Array.isArray(roleNames) || roleNames.length === 0) {
        throw new Error("Please select at least one role.");
    }

    const allowedRoles = [
        "customer",
        "service_provider",
        "job_seeker",
        "employer",
        "business_owner"
    ];

    const validRoles = [...new Set(roleNames)]
        .filter(role => allowedRoles.includes(role));

    if (validRoles.length === 0) {
        throw new Error("Please select a valid role.");
    }

    const { error } = await supabaseClient.rpc(
        "request_user_roles",
        {
            p_role_names: validRoles
        }
    );

    if (error) {
        console.error("Role request error:", error);
        throw error;
    }

    localStorage.removeItem("oqavira_selected_roles");

    return true;
}




/* =====================================================
   4. AUTHENTICATION FORM NAVIGATION
===================================================== */

// SHOW AUTHENTICATION SCREEN
function showAuthCard(card) {

    if (!card) return;

    [
        roleCard,
        registerCard,
        loginCard,
        forgotCard,
        newPasswordCard,
        verifyCard
    ].forEach(item => {

        if (item) {
            item.classList.add("hidden");
        }

    });

    card.classList.remove("hidden");

    hideMessage();

    const authentication = getElement("authentication");

    if (authentication) {
        authentication.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}


// GENERAL CLICK LISTENER
function addClickListener(id, callback) {

    const element = getElement(id);

    if (element) {
        element.addEventListener("click", callback);
    }

}


// OPEN ROLE SELECTION
addClickListener("registerNavBtn", () => {
    showAuthCard(roleCard);
});

addClickListener("heroRegisterBtn", () => {
    showAuthCard(roleCard);
});

addClickListener("showRegisterBtn", () => {
    showAuthCard(roleCard);
});


// OPEN LOGIN
addClickListener("roleLoginBtn", () => {
    showAuthCard(loginCard);
});

addClickListener("showLoginBtn", () => {
    showAuthCard(loginCard);
});


// PASSWORD RECOVERY NAVIGATION
addClickListener("forgotPasswordBtn", () => {
    showAuthCard(forgotCard);
});

addClickListener("backToLoginBtn", () => {
    showAuthCard(loginCard);
});


// OTHER REGISTRATION BUTTONS
document.querySelectorAll("[data-auth='register']")
    .forEach(button => {

        button.addEventListener("click", () => {
            showAuthCard(roleCard);
        });

    });





// HANDLE ROLE SELECTION
if (roleForm) {

    roleForm.addEventListener("submit", function(event) {

        event.preventDefault();

        selectedRoles = Array.from(
            roleForm.querySelectorAll(
                'input[name="userRole"]:checked'
            )
        ).map(input => input.value);

        const message = getElement("roleSelectionMessage");

        if (selectedRoles.length === 0) {

            if (message) {
                message.textContent = "Please select at least one role.";
            }

            return;
        }

        // Save selected roles before registration.
        localStorage.setItem(
            "oqavira_selected_roles",
            JSON.stringify(selectedRoles)
        );

        // Continue to registration without checking for a session.
        showAuthCard(registerCard);

    });

}














/* =====================================================
   4. AUTHENTICATION FORM NAVIGATION
===================================================== */

// OPEN ROLE SELECTION
/*
addClickListener("registerNavBtn", () => {
    showAuthCard(roleCard);
});

addClickListener("heroRegisterBtn", () => {
    showAuthCard(roleCard);
});

addClickListener("showRegisterBtn", () => {
    showAuthCard(roleCard);
});
!


// OPEN LOGIN
addClickListener("roleLoginBtn", () => {
    showAuthCard(loginCard);
});

addClickListener("showLoginBtn", () => {
    showAuthCard(loginCard);
});


// PASSWORD RECOVERY NAVIGATION
addClickListener("forgotPasswordBtn", () => {
    showAuthCard(forgotCard);
});

addClickListener("backToLoginBtn", () => {
    showAuthCard(loginCard);
});


// OTHER REGISTRATION BUTTONS
document.querySelectorAll("[data-auth='register']")
    .forEach(button => {

        button.addEventListener("click", () => {
            showAuthCard(roleCard);
        });

    });


addClickListener("registerNavBtn", () => {
    showAuthCard(registerCard);
});

addClickListener("heroRegisterBtn", () => {
    showAuthCard(registerCard);
});



addClickListener("registerNavBtn", () => {
    showAuthCard(roleCard);
});

addClickListener("heroRegisterBtn", () => {
    showAuthCard(roleCard);
});

addClickListener("roleLoginBtn", () => {
    showAuthCard(loginCard);
})

addClickListener("showLoginBtn", () => {
    showAuthCard(loginCard);
});






addClickListener("forgotPasswordBtn", () => {
    showAuthCard(forgotCard);
});

addClickListener("backToLoginBtn", () => {
    showAuthCard(loginCard);
});


document.querySelectorAll("[data-auth='register']")
    .forEach(button => {

        button.addEventListener("click", () => {
            showAuthCard(registerCard);
        });

    });
*/

/* =====================================================
   5. CREATE USER PROFILE
===================================================== */

async function createUserProfile(user, firstName, lastName, username) {

    if (!user) {
        throw new Error("User account not found.");
    }

    const { error } = await supabaseClient
        .from("profiles")
        .upsert(
            {
                user_id: user.id,
                first_name: firstName,
                last_name: lastName,
                username: username
            },
            {
                onConflict: "user_id"
            }
        );

    if (error) {
        throw error;
    }
}

   



/* =====================================================
   6. USER REGISTRATION
===================================================== */





if (registerForm) {

    registerForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();

            hideMessage();

            const firstName =
                getElement("firstName")?.value.trim();
                let username =
    getElement("registerUsername")?.value.trim().toLowerCase();

            const lastName =
                getElement("lastName")?.value.trim();

            const email =
                getElement("registerEmail")?.value.trim();

            const phone =
                window.oqNormalizePhone(getElement("registerPhone")?.value);

            const password =
                getElement("registerPassword")?.value;
                
                
       const confirmPassword =
    getElement("registerConfirmPassword")?.value;         
                
                    
                                

            const agreeTerms =
                getElement("agreeTerms")?.checked;

            // the username is made automatically from the name (see OqUsername)
            if (!username && firstName && lastName && window.OqUsername) {
                try { username = await window.OqUsername.make(firstName, lastName); } catch (e) { username = ""; }
            }

            // VALIDATE REQUIRED FIELDS
            if (!firstName || !lastName || !username || !email || !password) {

                showMessage(
                    "Please complete all required fields.",
                    "error"
                );

                return;
            }
            // the phone box only exists once the new signup page is installed
            if (getElement("registerPhone") && !phone) {
                showMessage(
                    "Enter a valid Nigerian mobile number, for example 0803 123 4567.",
                    "error"
                );
                return;
            }

            if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    showMessage(
        "Username must be 3–20 characters using only letters, numbers, and underscores.",
        "error"
    );
    return;
}

            // VALIDATE PASSWORD LENGTH
            if (password.length < 8) {

                showMessage(
                    "Password must contain at least 8 characters.",
                    "error"
                );

                return;
            }

            // CONFIRM PASSWORD
            if (password !== confirmPassword) {

                showMessage(
                    "Your passwords do not match.",
                    "error"
                );

                return;
            }

            // TERMS AND CONDITIONS
            if (!agreeTerms) {

                showMessage(
                    "Please accept the Terms of Service.",
                    "error"
                );

                return;
            }

            // GET SELECTED ROLES
            let rolesForSignup = selectedRoles;

            if (!rolesForSignup || rolesForSignup.length === 0) {

                try {

                    rolesForSignup = JSON.parse(
                        localStorage.getItem(
                            "oqavira_selected_roles"
                        ) || "[]"
                    );

                } catch (error) {

                    rolesForSignup = [];

                }

            }

            // ALLOWED PUBLIC ROLES
            const allowedRoles = [
                "customer",
                "service_provider",
                "job_seeker",
                "employer",
                "business_owner"
            ];

            rolesForSignup = [...new Set(rolesForSignup)]
                .filter(role => allowedRoles.includes(role));

            if (rolesForSignup.length === 0) {

                showMessage(
                    "Please select at least one role.",
                    "error"
                );

                showAuthCard(roleCard);

                return;
            }

            // DISABLE SUBMIT BUTTON
            const submitButton = registerForm.querySelector(
                'button[type="submit"]'
            );

            if (submitButton) {

                submitButton.disabled = true;

                submitButton.textContent =
                    "Creating account...";

            }

            try {
            // CHECK USERNAME AVAILABILITY
const { data: existingUsername, error: usernameError } =
    await supabaseClient
        .from("profiles")
        .select("user_id")
        .ilike("username", username)
        .limit(1);

if (usernameError) throw usernameError;

if (existingUsername && existingUsername.length > 0) {
    throw new Error("That username is already taken. Please choose another.");
}

                // ONE ACCOUNT PER PHONE NUMBER (skipped quietly if the SQL is not installed yet)
                try {
                    if (!phone) throw new Error("skip");
                    const free = await supabaseClient.rpc("oq_phone_available", { p_phone: phone });
                    if (!free.error && free.data === false) {
                        throw new Error("That phone number is already used by another account.");
                    }
                } catch (phoneError) {
                    if (/already used/i.test(String(phoneError.message))) throw phoneError;
                }

                // CREATE SUPABASE ACCOUNT
                const { data, error } =
                    await supabaseClient.auth.signUp({

                        email: email,

                        password: password,



options: {
    emailRedirectTo: /^https?:$/.test(location.protocol) ? location.origin : "https://oqavira.com.ng",

    data: {
        first_name: firstName,
        last_name: lastName,
        username: username,
        phone: phone,
        selected_roles: rolesForSignup
    }
}
                                                                                                                 

                        

                    });

                if (error) throw error;

                if (!data.user) {

                    throw new Error(
                        "Account creation could not be confirmed."
                    );

                }

                // SAVE PROFILE AND ROLES IF SESSION EXISTS
                if (data.session) {

                    await createUserProfile(
    data.user,
    firstName,
    lastName,
    username
);
                       
                      
                        
                   
                    
                    

                    await saveUserRoles(
                        data.user,
                        rolesForSignup
                    );

                    localStorage.removeItem(
                        "oqavira_selected_roles"
                    );

                    await showDashboard(data.user);

                    showMessage(
                        "Your account has been created successfully!"
                    );

                } else {

                    // KEEP ROLES FOR AFTER EMAIL VERIFICATION
                    localStorage.setItem(
                        "oqavira_selected_roles",
                        JSON.stringify(rolesForSignup)
                    );

                    if (window.OqVerify) {
                        window.OqVerify.open(email, true);
                    } else {
                        showMessage(
                            "Registration successful! Check your email to verify your account before logging in."
                        );
                    }

                }

                registerForm.reset();

                selectedRoles = [];

            } catch (error) {

                console.error(
                    "Registration error:",
                    error
                );

                showMessage(
                    error.message ||
                    "Unable to create your account.",
                    "error"
                );

            } finally {

                if (submitButton) {

                    submitButton.disabled = false;

                    submitButton.textContent =
                        "Create Account";

                }

            }

        }

    );

}


/* =====================================================
   7. USER LOGIN
===================================================== */

if (loginForm) {

    loginForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();

            hideMessage();

            const email =
                getElement("loginEmail")?.value.trim();

            const password =
                getElement("loginPassword")?.value;

            const submitButton = loginForm.querySelector(
                'button[type="submit"]'
            );

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Logging in...";
            }

            try {

                const { data, error } =
                    await supabaseClient.auth.signInWithPassword({

                        email: email,
                        password: password

                    });

                if (error) throw error;

                await showDashboard(data.user);

                loginForm.reset();

            } catch (error) {

                console.error("Login error:", error);

                if (/not confirmed/i.test(String((error && error.message) || "")) && window.OqVerify) {
                    window.OqVerify.open(email, false);
                    return;
                }

                showMessage(
                    error.message ||
                    "Login failed. Check your email and password.",
                    "error"
                );

            } finally {

                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = "Login";
                }

            }

        }

    );

}


/* =====================================================
   8. PASSWORD RECOVERY
===================================================== */

if (forgotForm) {

    forgotForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();

            hideMessage();

            const email =
                getElement("resetEmail")?.value.trim();

            const submitButton = forgotForm.querySelector(
                'button[type="submit"]'
            );

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Sending...";
            }

            try {

                if (!email) {
                    throw new Error("Enter your email address.");
                }

                const { error } =
                    await supabaseClient.auth.resetPasswordForEmail(
                        email,
                        {
                            redirectTo: window.location.origin
                        }
                    );

                if (error) throw error;

                showMessage(
                    "If an account exists for that email, a password reset link will be sent."
                );

                forgotForm.reset();

            } catch (error) {

                console.error("Password recovery error:", error);

                showMessage(
                    error.message ||
                    "Unable to send password reset email.",
                    "error"
                );

            } finally {

                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = "Send Reset Link";
                }

            }

        }

    );

}


/* =====================================================
   9. UPDATE RECOVERED PASSWORD
===================================================== */

if (newPasswordForm) {

    newPasswordForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();

            hideMessage();

const newPassword =
    getElement("newPassword")?.value;

const confirmPassword =
    getElement("confirmPassword")?.value;
                        

            if (!newPassword || newPassword.length < 8) {

                showMessage(
                    "Password must contain at least 8 characters.",
                    "error"
                );

                return;
            }

            if (newPassword !== confirmPassword) {

                showMessage(
                    "Passwords do not match.",
                    "error"
                );

                return;
            }

            const submitButton = newPasswordForm.querySelector(
                'button[type="submit"]'
            );

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Updating...";
            }

            try {

                const { error } =
                    await supabaseClient.auth.updateUser({

                        password: newPassword

                    });

                if (error) throw error;

                newPasswordForm.reset();

                showMessage(
                    "Your password has been updated successfully!"
                );

                await supabaseClient.auth.signOut();

                showAuthCard(loginCard);

            } catch (error) {

                console.error("Password update error:", error);

                showMessage(
                    error.message ||
                    "Unable to update your password.",
                    "error"
                );

            } finally {

                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = "Update Password";
                }

            }

        }

    );

}


/* =====================================================
   10. LOAD USER PROFILE
===================================================== */

async function loadUserProfile(user) {

    if (!user) {
        throw new Error("Please log in again.");
    }

    const { data, error } = await supabaseClient
        .from("profiles")
        .select("first_name, last_name, avatar_url, active_role")
        .eq("user_id", user.id)
        .maybeSingle();

    if (error) throw error;

    return data;

}


/* =====================================================
   11. UPDATE DASHBOARD INFORMATION
===================================================== */
function updateDashboardProfile(firstName, avatarUrl) {

    if (dashboardFirstName) {

        dashboardFirstName.textContent =
            firstName || "User";

    }

    if (dashboardProfileImage) {

        dashboardProfileImage.src =
            avatarUrl || DEFAULT_PROFILE_IMAGE;

    }

    if (communityComposerAvatar) {
        communityComposerAvatar.src =
            avatarUrl || DEFAULT_PROFILE_IMAGE;
    }

    if (communityComposerName) {
        communityComposerName.textContent =
            firstName || "Your profile";
    }
}

/* =====================================================
   HEADER AUTHENTICATION DISPLAY
===================================================== */

function updateHeaderSession(isLoggedIn, avatarUrl = null) {

    if (loginNavBtn) {
        loginNavBtn.classList.toggle("hidden", isLoggedIn);
    }

    if (registerNavBtn) {
        registerNavBtn.classList.toggle("hidden", isLoggedIn);
    }

    if (openProfileBtn) {
        openProfileBtn.classList.toggle("hidden", !isLoggedIn);
    }

    if (headerProfileImage && avatarUrl) {
        headerProfileImage.src = avatarUrl;
    }
}
/* =====================================================
   12. SHOW USER DASHBOARD
===================================================== */



// LOAD USER ROLES FROM SUPABASE
async function loadUserRoles(user) {

    if (!user) return [];

    const { data, error } = await supabaseClient
        .from("user_roles")
        .select(`
            roles (
                name
            )
        `)
        .eq("user_id", user.id);

    if (error) {
        console.error("Unable to load user roles:", error);
        throw error;
    }

    return (data || [])
        .map(item => item.roles?.name)
        .filter(Boolean);
}

async function showDashboard(user) {

    if (!user) return;

    try {

      console.log("Dashboard user ID:", user.id);
console.log("Dashboard user ID:", user.id);

// ADD CODE HERE
const { data: sessionData } =
    await supabaseClient.auth.getSession();

console.log(
    "Authenticated session user:",
    sessionData.session?.user?.id
);

console.log(
    "Dashboard function user:",
    user.id
);
 

const { data: profile, error } = await supabaseClient
    .from("profiles")
    .select("first_name, avatar_url, account_status")
    .eq("user_id", user.id)
    .maybeSingle();

if (error) {
    console.error("Profile lookup details:", error);
    throw error;
}

if (!profile) {
    throw new Error(
        "No profile found or profile access is blocked for user: " + user.id
    );
}

        if (error) throw error;

        if (profile.account_status === "suspended") {

            await supabaseClient.auth.signOut();

            if (dashboard) {
                dashboard.classList.add("hidden");
            }

            if (publicWebsite) {
                publicWebsite.classList.remove("hidden");
            }

            updateHeaderSession(false);

            showAuthCard(loginCard);

            showMessage(
                "Your account has been suspended. Please contact OQAVIRA support.",
                "error"
            );

            return;
        }

        if (publicWebsite) {
            publicWebsite.classList.add("hidden");
        }

        if (dashboard) {
            dashboard.classList.remove("hidden");
        }

        const firstName = profile.first_name || "User";
        const avatarUrl = profile.avatar_url || null;

        updateDashboardProfile(firstName, avatarUrl);
        updateHeaderSession(true, avatarUrl);

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    } catch (error) {

        console.error("Dashboard access error:", error);

        showMessage(
            "Account verification failed: " +
            (error.message || "Unknown error"),
            "error"
        );

        await supabaseClient.auth.signOut();
    }
}
  

/* =====================================================
   13. OPEN PROFILE PANEL
===================================================== */

if (openProfileBtn) {

    openProfileBtn.addEventListener(
        "click",
        async function() {

            if (!profilePanel || !profileMessage) return;

            profilePanel.classList.remove("hidden");
            loadActiveDashboard();
displayUserRoles();
            profileMessage.textContent = "Loading profile...";

            selectedProfilePicture = null;

            if (profilePictureInput) {
                profilePictureInput.value = "";
            }

            try {

                const { data: { user }, error: userError } =
                    await supabaseClient.auth.getUser();

                if (userError || !user) {
                    throw new Error("Please log in again.");
                }

                const profile = await loadUserProfile(user);

                if (profileEmail) {
                    profileEmail.textContent = user.email || "";
                }

                if (profileFirstName) {
                    profileFirstName.value =
                        profile?.first_name || "";
                }

                if (profileLastName) {
                    profileLastName.value =
                        profile?.last_name || "";
                }

                const avatarUrl =
                    profile?.avatar_url || DEFAULT_PROFILE_IMAGE;

                if (profileImage) {
                    profileImage.src = avatarUrl;
                }

                if (dashboardProfileImage) {
                    dashboardProfileImage.src = avatarUrl;
                }

                profileMessage.textContent = "";

            } catch (error) {

                console.error("Profile loading error:", error);

                profileMessage.textContent =
                    error.message || "Unable to load profile.";

            }

        }

    );

}




/* =====================================================
   SAVE USER ROLES
===================================================== */






/* =====================================================
   14. PROFILE PHOTO PREVIEW
===================================================== */

if (profilePictureInput) {

    profilePictureInput.addEventListener(
        "change",
        function() {

            const file = this.files?.[0];

            if (!file) return;

            if (!file.type.startsWith("image/")) {

                profileMessage.textContent =
                    "Please select a valid image.";

                this.value = "";
                selectedProfilePicture = null;

                return;
            }

            if (file.size > 5 * 1024 * 1024) {

                profileMessage.textContent =
                    "Your picture must be smaller than 5MB.";

                this.value = "";
                selectedProfilePicture = null;

                return;
            }

            selectedProfilePicture = file;

            if (profileImage) {

                const previewUrl = URL.createObjectURL(file);

                profileImage.src = previewUrl;

            }

            if (profileMessage) {

                profileMessage.textContent =
                    "Photo selected. Save your changes.";

            }

        }

    );

}


/* =====================================================
   15. SAVE PROFILE AND PROFILE PHOTO
===================================================== */

if (profileForm) {

    profileForm.addEventListener(
        "submit",
        async function(event) {

            event.preventDefault();

            const firstName =
                profileFirstName?.value.trim();

            const lastName =
                profileLastName?.value.trim();

            if (!firstName || !lastName) {

                if (profileMessage) {
                    profileMessage.textContent =
                        "Please complete both name fields.";
                }

                return;
            }

            if (saveProfileBtn) {
                saveProfileBtn.disabled = true;
                saveProfileBtn.textContent = "Saving...";
            }

            if (profileMessage) {
                profileMessage.textContent =
                    "Saving your profile...";
            }

            let uploadedFilePath = null;

            try {

                const { data: { user }, error: userError } =
                    await supabaseClient.auth.getUser();

                if (userError || !user) {
                    throw new Error("Please log in again.");
                }

                // Get existing profile.
                const existingProfile =
                    await loadUserProfile(user);

                let avatarUrl =
                    existingProfile?.avatar_url || null;

                // Upload new picture if selected.
                if (selectedProfilePicture) {

                    const extension =
                        selectedProfilePicture.name
                            .split(".")
                            .pop()
                            .toLowerCase();

                    const filePath =
                        `${user.id}/${Date.now()}.${extension}`;

                    const { error: uploadError } =
                        await supabaseClient.storage
                            .from(PROFILE_BUCKET)
                            .upload(
                                filePath,
                                selectedProfilePicture,
                                {
                                    contentType:
                                        selectedProfilePicture.type,

                                    upsert: false
                                }
                            );

                    if (uploadError) throw uploadError;

                    uploadedFilePath = filePath;

                    const { data: publicData } =
                        supabaseClient.storage
                            .from(PROFILE_BUCKET)
                            .getPublicUrl(filePath);

                    avatarUrl = publicData.publicUrl;

                }

                // Save profile details.
                const { error: updateError } =
                    await supabaseClient
                        .from("profiles")
                        .upsert(
                            {
                                user_id: user.id,
                                first_name: firstName,
                                last_name: lastName,
                                avatar_url: avatarUrl
                            },
                            {
                                onConflict: "user_id"
                            }
                        );

                if (updateError) {

                    // Remove the newly uploaded image if saving failed.
                    if (uploadedFilePath) {

                        await supabaseClient.storage
                            .from(PROFILE_BUCKET)
                            .remove([uploadedFilePath]);

                    }

                    throw updateError;

                }

                // Update dashboard immediately.
                updateDashboardProfile(
                    firstName,
                    avatarUrl
                );

                // Update profile image.
                if (profileImage) {

                    profileImage.src =
                        avatarUrl || DEFAULT_PROFILE_IMAGE;

                }

                selectedProfilePicture = null;

                if (profilePictureInput) {
                    profilePictureInput.value = "";
                }

                if (profileMessage) {

                    profileMessage.textContent =
                        "Your profile has been updated successfully!";

                }

            } catch (error) {

                console.error("Profile update error:", error);

                if (profileMessage) {

                    profileMessage.textContent =
                        error.message ||
                        "Unable to save your profile.";

                }

            } finally {

                if (saveProfileBtn) {

                    saveProfileBtn.disabled = false;

                    saveProfileBtn.textContent =
                        "Save Changes";

                }

            }

        }

    );

}


/* =====================================================
   16. CLOSE PROFILE PANEL
===================================================== */

if (closeProfileBtn) {

    closeProfileBtn.addEventListener("click", function() {

        if (profilePanel) {
            profilePanel.classList.add("hidden");
        }

    });

}

// "Back to Dashboard" button at the top of My Profile
(function () {
    const back = getElement("backToDashboardFromProfile");
    if (!back) return;
    back.addEventListener("click", function () {
        if (profilePanel) profilePanel.classList.add("hidden");
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
})();


/* =====================================================
   17. LOGOUT
===================================================== */

addClickListener("logoutBtn", async function() {

    const logoutButton = getElement("logoutBtn");

    if (logoutButton) {
        logoutButton.disabled = true;
        logoutButton.textContent = "Logging out...";
    }

    try {

        const { error } =
            await supabaseClient.auth.signOut();

        if (error) throw error;
updateHeaderSession(false);
        if (dashboard) {
            dashboard.classList.add("hidden");
        }

        if (publicWebsite) {
            publicWebsite.classList.remove("hidden");
        }

        if (profilePanel) {
            profilePanel.classList.add("hidden");
        }

        showAuthCard(loginCard);

        showMessage("You have successfully logged out.");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    } catch (error) {

        console.error("Logout error:", error);

        alert(
            error.message || "Unable to log out."
        );

    } finally {

        if (logoutButton) {
            logoutButton.disabled = false;
            logoutButton.textContent = "Logout";
        }

    }

});


/* =====================================================
   18. AUTHENTICATION STATE MONITORING
================================================*/
    
                          
                   

supabaseClient.auth.onAuthStateChange(
    (event, session) => {

        if (event === "PASSWORD_RECOVERY") {

            if (publicWebsite) {
                publicWebsite.classList.remove("hidden");
            }

            if (dashboard) {
                dashboard.classList.add("hidden");
            }
updateHeaderSession(false);
            showAuthCard(newPasswordCard);
            return;
        }

        if (session?.user) {

            setTimeout(async () => {

                try {

                    // Retrieve user metadata
                    const userMetadata =
                        session.user.user_metadata || {};

                    // Restore selected roles
                    const savedRoles = localStorage.getItem(
                        "oqavira_selected_roles"
                    );

                    const roles = savedRoles
                        ? JSON.parse(savedRoles)
                        : userMetadata.selected_roles;

                    if (Array.isArray(roles) && roles.length > 0) {

                        await saveUserRoles(
                            session.user,
                            roles
                        );
                    }

                    // Retrieve registration details
                    const firstName = userMetadata.first_name;
                    const lastName = userMetadata.last_name;

                    // Create or update profile
                    if (firstName && lastName) {

                       await createUserProfile(
    session.user,
    firstName,
    lastName,
    userMetadata.username
); 
   }                                                                                                                       

                    
         // Register this device's existing encryption identity
try {
    await window.oqaviraRegisterDevice();
    console.log("OQAVIRA device registration completed.");
} catch (deviceError) {
    console.error("Device registration error:", deviceError);

    showMessage(
        "Your account is open, but secure messaging setup needs attention. Please try again.",
        "error"
    );
}

// Open dashboard
await showDashboard(session.user);


                } catch (error) {

                    console.error(
                        "Authentication or role restoration error:",
                        error
                    );

                    showMessage(
                        "We couldn't finish setting up your account. Please try again.",
                        "error"
                    );
                }

            }, 0);

        } else {
updateHeaderSession(false);
            if (dashboard) {
                dashboard.classList.add("hidden");
            }

            if (publicWebsite) {
                publicWebsite.classList.remove("hidden");
            }
        }
    }
);









/* =====================================================
   19. INITIAL SESSION CHECK
===================================================== */

async function initializeOqavira() {

    try {

        const { data, error } =
            await supabaseClient.auth.getSession();

        if (error) throw error;

        if (data.session?.user) {

            await showDashboard(data.session.user);

        } else {

            if (dashboard) {
                dashboard.classList.add("hidden");
            }

            if (publicWebsite) {
                publicWebsite.classList.remove("hidden");
            }

        }

    } catch (error) {

        console.error("Session initialization error:", error);

    }

}


/* =====================================================
   20. DASHBOARD PLACEHOLDER BUTTONS
===================================================== */


// OQAVIRA DASHBOARD NAVIGATION

const servicesMarketplace =
    document.getElementById("servicesMarketplace");

const dashboardGrid =
    document.querySelector(".dashboard-grid");

const dashboardWelcome =
    document.querySelector(".dashboard-welcome");

const addServiceCard =
    document.getElementById("addServiceCard");



// OQAVIRA COMMUNITY NAVIGATION

const communityFeed =
    document.getElementById("communityFeed");

const openCommunityBtn =
    document.getElementById("openCommunityBtn");

const backFromCommunity =
    document.getElementById("backFromCommunity");


// LOAD OQAVIRA COMMUNITY POSTS

async function loadCommunityPosts() {

    const postsContainer =
        document.getElementById("communityPosts");

    postsContainer.textContent = "Loading posts...";

    try {

        const { data: posts, error } =
            await supabaseClient
                .from("posts")
                .select("id, user_id, content, image_url, created_at")
                .order("created_at", { ascending: false });

        if (error) throw error;

        postsContainer.innerHTML = "";

        if (!posts || posts.length === 0) {
            postsContainer.textContent = "No posts yet.";
            return;
        }

        posts.forEach(post => {

            const postCard = document.createElement("article");

            postCard.className = "community-post-card";

            const postText = document.createElement("p");
            postText.textContent = post.content || "";

            postCard.appendChild(postText);

            if (post.image_url) {

                const postImage = document.createElement("img");

                postImage.src = post.image_url;
                postImage.alt = "Community post image";
                postImage.style.maxWidth = "100%";

                postCard.appendChild(postImage);
            }

            const postDate = document.createElement("small");

            postDate.textContent =
                new Date(post.created_at).toLocaleString();

            postCard.appendChild(postDate);
            postCard.appendChild(makeReportButton("post", post.id, post.user_id));

            postsContainer.appendChild(postCard);

        });

    } catch (error) {

        console.error("Community feed error:", error);

        postsContainer.textContent =
            "Unable to load posts: " + error.message;

    }

}



// OPEN COMMUNITY
openCommunityBtn?.addEventListener("click", () => {

    dashboardGrid.classList.add("hidden");
    dashboardWelcome.classList.add("hidden");

    communityFeed.classList.remove("hidden");

});

// BACK TO DASHBOARD
backFromCommunity?.addEventListener("click", () => {

    communityFeed.classList.add("hidden");

    dashboardGrid.classList.remove("hidden");
    dashboardWelcome.classList.remove("hidden");

});


// OQAVIRA COMMUNITY TEXT BACKGROUND COLOURS

const communityColourButtons =
    document.querySelectorAll(".community-colour");

const communityPostTextarea =
    document.getElementById("communityPostContent");

communityColourButtons.forEach(button => {

    button.addEventListener("click", () => {

        const selectedColour = button.dataset.colour;

        communityPostTextarea.style.backgroundColor =
            selectedColour;

        // Improve text visibility
        communityPostTextarea.style.color =
    selectedColour === "#ffffff"
        ? "#18263a"
        : "#ffffff";

        // Highlight selected colour
        communityColourButtons.forEach(item => {
            item.classList.remove("selected");
        });

        button.classList.add("selected");

    });

});




// OQAVIRA PASSWORD SHOW/HIDE
document.addEventListener("click", function (event) {

    const button = event.target.closest(".toggle-password");

    if (!button) return;

    const group = button.closest(".password-group");

    if (!group) return;

    const input = group.querySelector("input");

    if (!input) return;

    const showPassword = input.type === "password";

    input.type = showPassword ? "text" : "password";

    button.textContent = showPassword ? "🙈" : "👁️";

    button.setAttribute(
        "aria-label",
        showPassword ? "Hide password" : "Show password"
    );

});



/* =================================
   OQAVIRA MESSAGES
================================= */



const openMessagesBtn =
    document.getElementById("openMessagesBtn");

const messagesSection =
    document.getElementById("messagesSection");

const backFromMessages =
    document.getElementById("backFromMessages");

const conversationsList =
    document.getElementById("conversationsList");
    
    
    
    const privateChatWindow =
    document.getElementById("privateChatWindow");

const messageLayout =
    document.querySelector(".oq-message-layout");







/* =====================================
   OQAVIRA MESSAGE HISTORY & REALTIME
===================================== */

let oqaviraActiveMessageChannel = null;
let oqaviraInboxChannel = null;
let oqaviraInboxUserId = null;


async function oqaviraStartInboxRealtime() {
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) return;

    // Prevent duplicate subscriptions.
    if (
        oqaviraInboxChannel &&
        oqaviraInboxUserId === user.id
    ) return;

    // Remove an old subscription if necessary.
    if (oqaviraInboxChannel) {
        await supabaseClient.removeChannel(
            oqaviraInboxChannel
        );

        oqaviraInboxChannel = null;
    }

    oqaviraInboxUserId = user.id;

    oqaviraInboxChannel = supabaseClient
        .channel("oqavira-inbox-" + user.id)

        // Listen for incoming messages.
        .on(
            "postgres_changes",
            {
                event: "INSERT",
                schema: "public",
                table: "messages"
            },
            payload => {
                if (payload.new.sender_id === user.id) return;

                if (messagesSection.classList.contains("hidden")) return;

                if (messageLayout.classList.contains("chat-open")) return;

                loadConversations();
            }
        )

        // Listen when messages are marked as read.
        .on(
            "postgres_changes",
            {
                event: "INSERT",
                schema: "public",
                table: "message_reads",
                filter: "user_id=eq." + user.id
            },
            () => {
                if (messagesSection.classList.contains("hidden")) return;

                if (messageLayout.classList.contains("chat-open")) return;

                loadConversations();
            }
        )

        .subscribe(status => {
            console.log("OQAVIRA inbox realtime:", status);
        });
}







async function oqaviraMarkMessageRead(message, userId) {
    if (
        !message?.id ||
        !message.conversation_id ||
        message.sender_id === userId
    ) return;

    const { error } = await supabaseClient
        .from("message_reads")
        .upsert(
            {
                message_id: message.id,
                conversation_id: message.conversation_id,
                user_id: userId
            },
            {
                onConflict: "message_id,user_id",
                ignoreDuplicates: true
            }
        );

    if (error) {
        console.error("Could not mark message as read:", error);
    }
}

async function oqaviraUpdateReadStatus(messageId) {
    const { data, error } = await supabaseClient
        .from("message_reads")
        .select("user_id, read_at")
        .eq("message_id", messageId);

    if (error) {
        console.error("Read receipt lookup failed:", error);
        return;
    }

    const receipt = document.querySelector(
        `[data-read-for="${messageId}"]`
    );

    if (!receipt) return;

    const { data: authData } =
        await supabaseClient.auth.getUser();

    const currentUserId = authData?.user?.id;

    const someoneElseRead = (data || []).some(
        item => item.user_id !== currentUserId
    );

    receipt.textContent = someoneElseRead ? "✓✓" : "✓";
    receipt.style.color = someoneElseRead ? "#1685e8" : "#888";
}


function oqaviraRenderMessage(message, plainText, currentUserId) {
    const messageList =
        document.getElementById("privateMessageList");

    if (!messageList || !message?.id) return;

    if (
        messageList.querySelector(
            `[data-message-id="${message.id}"]`
        )
    ) return;

    const empty = messageList.querySelector(".oq-chat-empty");
    if (empty) empty.remove();

    const wrapper = document.createElement("div");
    wrapper.className = "oq-message-item";
    wrapper.dataset.messageId = message.id;
    wrapper.dataset.createdAt = message.created_at || new Date().toISOString();
    wrapper.dataset.senderId = message.sender_id || "";

    const bubble = document.createElement("div");
    bubble.className = "oq-message-bubble";

    const outgoing = message.sender_id === currentUserId;

wrapper.classList.add(
    outgoing ? "is-outgoing" : "is-incoming"
);


    bubble.classList.add(
        outgoing
            ? "oq-message-outgoing"
            : "oq-message-incoming"
    );
    
    
    wrapper._oqRaw = plainText;
    wrapper._oqConv = message.conversation_id;
    let forwarded = false;
    let attachmentMessage = null;
    let replyData = null;

try {
    const parsed = JSON.parse(plainText);

    if (parsed && parsed.oqavira_reply === 1) {
        replyData = parsed.reply || null;
        plainText = String(parsed.text || "");
    } else if (parsed && parsed.oqavira_fwd === 1) {
        forwarded = true;
        plainText = String(parsed.text || "");
    } else if (parsed && parsed.oqavira_attachment === 1) {
        attachmentMessage = parsed;
        replyData = parsed.reply || null;
        forwarded = !!parsed.forwarded;
    }
} catch (error) {
    // This is a normal text message.
}

if (attachmentMessage) {
    const attachment = attachmentMessage.attachment;

    const fileButton = document.createElement("button");
    fileButton.type = "button";
    fileButton.dataset.oqType = attachment.type || "";
    fileButton.textContent =
        String(attachment.type || "").startsWith("audio/") ? "▶ Voice message" :
        String(attachment.type || "").startsWith("image/") ? "🖼️ Photo (tap to load)" :
        "📎 " + attachment.name;

    fileButton.addEventListener("click", async () => {
        try {
            fileButton.disabled = true;
            fileButton.textContent = "Decrypting...";

            const key = await window.oqaviraGetConversationKey(
                message.conversation_id
            );

            const blob =
                await window.oqaviraDownloadAndDecryptAttachment(
                    attachment,
                    key
       );   
       

            const url = URL.createObjectURL(blob);

if (attachment.type.startsWith("audio/")) {
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.preload = "auto";
    audio.src = url;
    audio.className = "oq-voice";
    bubble.appendChild(audio);
    fileButton.style.display = "none";
    audio.play().catch(function () {});
} else if (attachment.type.startsWith("image/")) {
    const preview = document.createElement("img");
    preview.addEventListener("click", () => {
        if (window.oqViewImage) window.oqViewImage(url, attachment.name);
    });

    preview.src = url;
    preview.alt = attachment.name;
    preview.style.width = "100%";
    preview.style.maxWidth = "260px";
    preview.style.height = "auto";
    preview.style.display = "block";
    preview.style.borderRadius = "10px";
    preview.style.marginTop = "8px";

    bubble.appendChild(preview);
    fileButton.textContent = "Image displayed";
    fileButton.style.display = "none";
} else {
    const link = document.createElement("a");

    link.href = url;
    link.download = attachment.name;
    link.click();

    fileButton.textContent = "📎 " + attachment.name;
}
            
            
            
        } catch (error) {
            console.error("Attachment download failed:", error);
            fileButton.textContent = "Download failed. Try again.";
        } finally {
            fileButton.disabled = false;
        }
    });

    bubble.appendChild(fileButton);

    if (attachmentMessage.caption) {
        const caption = document.createElement("p");
        caption.textContent = attachmentMessage.caption;
        bubble.appendChild(caption);
    }
} else {
    bubble.textContent = plainText;
}
    

   



    if (forwarded) {
        const tag = document.createElement("div");
        tag.className = "oq-fwd";
        tag.textContent = "↪ Forwarded";
        bubble.prepend(tag);
    }

    if (replyData && replyData.text !== undefined) {
        const quote = document.createElement("div");
        quote.className = "oq-quote";
        quote.dataset.replyTo = replyData.id || "";
        const who = document.createElement("strong");
        who.textContent = replyData.name || "Message";
        const what = document.createElement("span");
        what.textContent = String(replyData.text || "").slice(0, 140);
        quote.append(who, what);
        quote.addEventListener("click", () => {
            const target = document.querySelector('#privateMessageList [data-message-id="' + replyData.id + '"]');
            if (target) {
                target.scrollIntoView({ behavior: "smooth", block: "center" });
                target.classList.add("oq-flash");
                setTimeout(() => target.classList.remove("oq-flash"), 1400);
            }
        });
        bubble.prepend(quote);
    }

    const time = document.createElement("small");
    time.className = "oq-message-time";

    time.textContent = message.created_at
        ? new Date(message.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        })
        : "";
        
        

    wrapper.append(bubble, time);

    if (outgoing) {
        const receipt = document.createElement("small");

        receipt.dataset.readFor = message.id;
        receipt.textContent = "✓";
        receipt.style.marginLeft = "6px";
        receipt.style.color = "#888";

        wrapper.appendChild(receipt);

        oqaviraUpdateReadStatus(message.id);
    }

    messageList.appendChild(wrapper);
    messageList.scrollTop = messageList.scrollHeight;
}



async function oqaviraStartMessageHistory(
    conversationId,
    messageList,
    securityStatus
) {
    try {
        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) throw new Error("Please log in.");

        // Get this device's conversation encryption key.
        // A brand-new conversation has no key yet: it is created with the first message.
        let conversationKey = null;
        let keyProblem = null;

        try {
            conversationKey =
                await window.oqaviraGetConversationKey(
                    conversationId
                );
        } catch (keyError) {
            keyProblem = keyError;
        }

        // Load existing encrypted messages.
        const { data: messages, error } =
            await supabaseClient
                .from("messages")
                .select("*")
                .eq("conversation_id", conversationId)
                .is("deleted_at", null)
                .order("created_at", { ascending: true });

        if (error) throw error;

        // Messages exist but this phone has no key for them: that is a real problem.
        if (!conversationKey && (messages || []).length) {
            throw keyProblem || new Error("The conversation key is not available on this phone.");
        }

        // A key problem that is not "no key yet" is also real.
        if (!conversationKey && keyProblem &&
            !/No encryption key found|not found in your recovery backup|No usable restored conversation backup|Secure recovery storage is unavailable/i.test(String(keyProblem.message || ""))) {
            throw keyProblem;
        }

        messageList.replaceChildren();

        for (const message of messages || []) {
            try {
                const plainText =
                    await window.oqaviraDecryptMessage(
                        message.ciphertext,
                        conversationKey
                    );
                    
                oqaviraRenderMessage(
    message,
    plainText,
    user.id
);

if (message.sender_id !== user.id) {
    await oqaviraMarkMessageRead(message, user.id);
}    

                         
                                                              
         } catch (decryptError) {
                console.error(
                    "Message decryption failed:",
                    message.id,
                    decryptError
                );
            }
        }

        if (!messageList.children.length) {
            const empty = document.createElement("div");
            empty.className = "oq-chat-empty";
            empty.textContent = "Your messages will appear here.";
            messageList.appendChild(empty);
        }

        // Remove the previous conversation subscription.
        if (oqaviraActiveMessageChannel) {
            await supabaseClient.removeChannel(
                oqaviraActiveMessageChannel
            );

            oqaviraActiveMessageChannel = null;
        }

        // Listen for newly inserted messages.
        oqaviraActiveMessageChannel =
            supabaseClient
                .channel("oqavira-messages-" + conversationId)
                .on(
                    "postgres_changes",
                    {
                        event: "INSERT",
                        schema: "public",
                        table: "messages",
                        filter: "conversation_id=eq." + conversationId
                    },
                    async payload => {
                        const newMessage = payload.new;

                        if (newMessage.deleted_at) return;

                        // Ignore messages already displayed.
                        if (
                            messageList.querySelector(
                                `[data-message-id="${newMessage.id}"]`
                            )
                        ) return;

                        try {
                            // First message of a new conversation: the key was created just now.
                            if (!conversationKey) {
                                conversationKey =
                                    await window.oqaviraGetConversationKey(
                                        conversationId
                                    );
                            }

                            const plainText =
                                await window.oqaviraDecryptMessage(
                                    newMessage.ciphertext,
                                    conversationKey
                                );

                            oqaviraRenderMessage(
                                newMessage,
                                plainText,
                                user.id
                            );
                            
                            if (newMessage.sender_id !== user.id) {
    await oqaviraMarkMessageRead(newMessage, user.id);
}
                            

                        } catch (decryptError) {
                            console.error(
                                "Incoming message decryption failed:",
                                decryptError
                            );
                        }
                    }
                )
                
               
               
                           
                .on(
                    "postgres_changes",
                    {
                        event: "INSERT",
                        schema: "public",
                        table: "message_reads",
                        filter: "conversation_id=eq." + conversationId
                    },
                    payload => {
                        oqaviraUpdateReadStatus(
                            payload.new.message_id
                        );
                    }
                )
                
                          .subscribe(status => {
                    console.log(
                        "OQAVIRA message realtime:",
                        status
                    );
                });

        securityStatus.textContent =
            "Message history loaded. Listening for new messages.";                        
        if (window.__oqKeyRetry) delete window.__oqKeyRetry[conversationId];

    } catch (error) {
        console.error(
            "Message history loading failed:",
            error
        );

        // Messages are here but this phone has not been given the chat key yet.
        // That is normal for a brand-new chat: it opens by itself in a moment.
        if (/No usable restored|No encryption key found|not found in your recovery backup|still being secured|key is not available/i
                .test(String((error && error.message) || ""))) {

            const note = document.createElement("div");
            note.className = "oq-chat-empty oq-chat-waiting";
            note.textContent = "🔒 Securing this chat. Your messages will appear here in a moment. You don't need to do anything.";
            messageList.replaceChildren(note);

            securityStatus.textContent = "Securing this chat...";

            window.__oqKeyRetry = window.__oqKeyRetry || {};
            window.__oqKeyTimer = window.__oqKeyTimer || {};
            window.__oqKeyRetry[conversationId] = (window.__oqKeyRetry[conversationId] || 0) + 1;

            if (window.__oqKeyRetry[conversationId] <= 60 && !window.__oqKeyTimer[conversationId]) {
                window.__oqKeyTimer[conversationId] = setTimeout(function () {
                    window.__oqKeyTimer[conversationId] = null;
                    if (document.body.contains(messageList)) {
                        oqaviraStartMessageHistory(conversationId, messageList, securityStatus);
                    }
                }, 12000);
            }
            return;
        }

        securityStatus.textContent =
            "Unable to load messages: " + error.message;
    }
}










function openPrivateChat(
    conversationId,
    displayName,
    recipientUserId
) { 


    if (!privateChatWindow || !messageLayout) return;

messageLayout.classList.add("chat-open");
document.body.classList.add("oq-chat-screen-open");
privateChatWindow.dataset.conversationId = conversationId;
privateChatWindow.dataset.recipientUserId = recipientUserId;
privateChatWindow.replaceChildren();
  

    // CHAT HEADER
    const header = document.createElement("div");
    header.className = "oq-demo-chat-header";

    const backButton = document.createElement("button");
    backButton.type = "button";
    backButton.textContent = "←";
    backButton.setAttribute("aria-label", "Back to conversations");

backButton.addEventListener("click", () => {
    messageLayout.classList.remove("chat-open");
    document.body.classList.remove("oq-chat-screen-open");
});
    const profile = document.createElement("div");
    profile.className = "oq-chat-profile";

    const avatar = document.createElement("div");
    avatar.className = "conversation-avatar";
    avatar.textContent = displayName
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word.charAt(0).toUpperCase())
        .join("");

    const profileDetails = document.createElement("div");

    const name = document.createElement("strong");
    name.textContent = displayName;

    const status = document.createElement("small");
    status.textContent = "Private conversation";

    profileDetails.append(name, status);
    profile.append(avatar, profileDetails);
    header.append(backButton, profile, window.oqChatMenu ? window.oqChatMenu(recipientUserId, displayName) : document.createComment(""));

    // MESSAGE HISTORY AREA
    const messageList = document.createElement("div");
    messageList.className = "oq-demo-message-list";
    messageList.id = "privateMessageList";

    const emptyState = document.createElement("div");
    emptyState.className = "oq-chat-empty";
    emptyState.textContent = "Your messages will appear here.";

    messageList.appendChild(emptyState);
    
    
    
// COMPOSER
const composer = document.createElement("form");
composer.className = "oq-demo-send-form";

// Expanding message input
const input = document.createElement("textarea");
input.id = "privateMessageInput";
input.rows = 1;
input.placeholder = "Write a message...";
input.autocomplete = "off";
input.setAttribute("aria-label", "Write a message");
input.style.resize = "none";
input.style.overflowY = "hidden";

// Automatically expand while typing
input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height =
        Math.min(input.scrollHeight, 120) + "px";

    input.style.overflowY =
        input.scrollHeight > 120 ? "auto" : "hidden";
});

// Composer controls container
const composerMain = document.createElement("div");
composerMain.className = "oq-composer-main";

// Emoji button
const emojiButton = document.createElement("button");
emojiButton.type = "button";
emojiButton.className = "oq-composer-icon-btn";
emojiButton.textContent = "😊";
emojiButton.setAttribute("aria-label", "Choose emoji");

// Emoji picker
const emojiTray = document.createElement("div");
emojiTray.className = "oq-emoji-tray";
emojiTray.hidden = true;

const emojis = [
    "😀", "😂", "🥰", "😍", "😊",
    "😉", "😭", "😎", "🙏", "❤️",
    "👍", "👎", "🔥", "🎉", "👏",
    "🤝", "💯", "😘", "🤔", "🙌"
];

emojis.forEach(emoji => {
    const emojiOption = document.createElement("button");
    emojiOption.type = "button";
    emojiOption.textContent = emoji;
    emojiOption.className = "oq-emoji-option";

    emojiOption.addEventListener("click", () => {
        const start = input.selectionStart;
        const end = input.selectionEnd;

        input.setRangeText(emoji, start, end, "end");
        input.dispatchEvent(new Event("input"));

        input.focus();
    });

    emojiTray.appendChild(emojiOption);
});

emojiButton.addEventListener("click", () => {
    emojiTray.hidden = !emojiTray.hidden;
});

// Attachment picker
const attachmentButton = document.createElement("button");
attachmentButton.type = "button";
attachmentButton.className = "oq-composer-icon-btn";
attachmentButton.textContent = "📎";
attachmentButton.setAttribute("aria-label", "Attach file");



const attachmentInput = document.createElement("input");
attachmentInput.type = "file";

attachmentInput.accept =
    "image/jpeg,image/png,image/webp,application/pdf";
attachmentInput.multiple = false;




attachmentInput.hidden = true;



attachmentButton.addEventListener("click", () => {
    attachmentInput.click();
});

// Camera picker
const cameraButton = document.createElement("button");
cameraButton.type = "button";
cameraButton.className = "oq-composer-icon-btn";
cameraButton.textContent = "📷";
cameraButton.setAttribute("aria-label", "Take a photo");

const cameraInput = document.createElement("input");
cameraInput.type = "file";
cameraInput.accept = "image/*";
cameraInput.setAttribute("capture", "environment");
cameraInput.hidden = true;

cameraButton.addEventListener("click", () => {
    cameraInput.click();
});

attachmentInput.addEventListener("change", () => {
    if (attachmentInput.files.length) {
        securityStatus.textContent =
            "File selected: " + attachmentInput.files[0].name;
    }
});

cameraInput.addEventListener("change", () => {
    if (cameraInput.files.length) {
        securityStatus.textContent = "Photo selected.";
    }
});



// Add controls to composer
composerMain.append(
    emojiButton,
    input,
    attachmentButton,
    cameraButton
);

const sendButton = document.createElement("button");
sendButton.type = "submit";
sendButton.textContent = "Send";

composer.append(
    composerMain,
    sendButton,
    emojiTray,
    attachmentInput,
    cameraInput
);


    

    



    

    // SECURITY STATUS
    const securityStatus = document.createElement("p");
    securityStatus.className = "oq-message-security-status";
    securityStatus.textContent =
        "Secure message sending is being prepared.";
             
    
/* When the other person has not set up secure chat yet, keep the text
   in the box and try again every 20 seconds (up to 30 minutes). */
let waitTimer = null;

function stopWaiting() {
    if (waitTimer) clearInterval(waitTimer);
    waitTimer = null;
}

function startWaiting(text) {

    if (waitTimer) return;

    let tries = 0;

    waitTimer = setInterval(function () {

        tries += 1;

        if (!document.body.contains(sendButton) || input.value.trim() !== text || tries > 90) {
            stopWaiting();
            return;
        }

        if (!sendButton.disabled) composer.requestSubmit();

    }, 20000);
}

composer.addEventListener("submit", async event => {
    event.preventDefault();
    
    

    const messageText = input.value.trim();

const selectedFile =
    attachmentInput.files[0] || cameraInput.files[0];

if (!messageText && !selectedFile) return;
    
    

    const conversationId =
        privateChatWindow.dataset.conversationId;

    const recipientUserId =
        privateChatWindow.dataset.recipientUserId;

    if (!conversationId || !recipientUserId) {
        securityStatus.textContent =
            "Conversation information is missing.";
        return;
    }

    sendButton.disabled = true;
    securityStatus.textContent = "Encrypting message...";

    try {
        // make sure this phone's own secure key is registered (quiet, once per visit)
        if (typeof window.oqEnsureMyDevice === "function") {
            await Promise.race([
                window.oqEnsureMyDevice(),
                new Promise(function (resolve) { setTimeout(resolve, 4000); })
            ]);
        }

        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
            throw new Error("Please log in again.");
        }

        let conversationKey;
        let handoverPending = false;

        try {
            conversationKey =
                await window.oqaviraGetConversationKey(
                    conversationId
                );

        } catch (keyError) {

            const noKeyYet =
                /No encryption key found|not found in your recovery backup|No usable restored conversation backup|Secure recovery storage is unavailable/i
                    .test(String(keyError.message || ""));

            if (!noKeyYet) {
                throw keyError;
            }

            // Only start a new key when the conversation is really new.
            // If messages already exist, replacing the key would lock people out of them.
            const existingMessages = await supabaseClient
                .from("messages")
                .select("id")
                .eq("conversation_id", conversationId)
                .limit(1);

            if (existingMessages.error) throw existingMessages.error;

            if (existingMessages.data && existingMessages.data.length) {
                throw new Error(
                    "This chat is still being secured on this phone. " +
                    "Ask " + (displayName || "the other person") + " to open OQAVIRA once " +
                    "(the key is shared automatically), then try again."
                );
            }

            securityStatus.textContent =
                "Creating secure conversation key...";

            const result =
                await window.oqaviraCreateAndDistributeConversationKey(
                    conversationId,
                    recipientUserId,
                    { allowPending: true }
                );

            conversationKey = result.key;

            if (result.pendingRecipient && window.OqHandover) {
                window.OqHandover.add(conversationId, recipientUserId);
                handoverPending = true;
            }
        }



        securityStatus.textContent = "Encrypting message...";
        
let contentToEncrypt = messageText;
const replyInfo = window.oqPeekReply ? window.oqPeekReply() : null;

if (replyInfo && !selectedFile) {
    contentToEncrypt = JSON.stringify({
        oqavira_reply: 1,
        reply: replyInfo,
        text: messageText
    });
}

if (selectedFile) {
    securityStatus.textContent = "Encrypting attachment...";

    const attachment =
        await window.oqaviraEncryptAndUploadAttachment(
            selectedFile,
            conversationId,
            conversationKey
        );

    contentToEncrypt = JSON.stringify({
        oqavira_attachment: 1,
        attachment: attachment,
        caption: messageText,
        reply: replyInfo || undefined
    });
}

securityStatus.textContent = "Encrypting message...";

const encryptedMessage =
    await window.oqaviraEncryptMessage(
        contentToEncrypt,
        conversationKey
    );
        
                      

        const { data: savedMessage, error: sendError } =
            await supabaseClient
                .from("messages")
                .insert({
                    conversation_id: conversationId,
                    sender_id: user.id,
                    ciphertext: encryptedMessage.ciphertext,
                    encryption_version:
                        encryptedMessage.encryption_version
                })
                .select()
                .single();

        if (sendError) throw sendError;
        
        
oqaviraRenderMessage(
    savedMessage,
    contentToEncrypt,
    user.id
);

attachmentInput.value = "";
cameraInput.value = "";
if (window.oqClearReply) window.oqClearReply();
  
    
    

               
                input.value = "";
                input.style.height = "auto";
input.style.overflowY = "hidden";
emojiTray.hidden = true;
        stopWaiting();

        securityStatus.textContent = handoverPending
            ? "Sent ✓ " + (displayName || "They") + " will see it as soon as they open OQAVIRA."
            : "Encrypted message sent successfully.";

input.style.height = "auto";
input.style.overflowY = "hidden";
    } catch (error) {
        console.error("Message sending failed:", error);

        const reason = String((error && error.message) || "");
        let hint = "";

        if (/no verified registered device/i.test(reason)) {

            // not an error the sender can fix: wait for the other person
            startWaiting(messageText);

            securityStatus.textContent =
                (displayName || "The other person") +
                " has not set up secure chat yet. Your message is still in the box and will be sent automatically when they are ready.";

            return;

        } else if (/current device is not registered|signing identity|Device identity|secure browser connection|Web Crypto/i.test(reason)) {
            hint = " Open Dashboard → Messaging check on this phone and tap Repair messaging.";
        }

        securityStatus.textContent =
            "Message not sent: " + reason + hint;

    } finally {
        sendButton.disabled = false;
    }
});
  
        

   
  privateChatWindow.append(
    header,
    messageList,
    composer,
    securityStatus
);

// Load messages, then refresh unread counts.
oqaviraStartMessageHistory(
    conversationId,
    messageList,
    securityStatus
).then(() => {
    loadConversations();

    // If this phone has the key, quietly share it with the other person's
    // registered phones that do not have it yet (best effort, once per visit).
    if (window.oqaviraAddDeviceToExistingConversation && recipientUserId &&
        !window.__oqSharedKeys?.[conversationId]) {

        window.__oqSharedKeys = window.__oqSharedKeys || {};
        window.__oqSharedKeys[conversationId] = true;

        window.oqaviraAddDeviceToExistingConversation(conversationId, recipientUserId)
            .catch(function () { /* nothing to share, or no key here */ });
    }
});
}




    
   

async function loadConversations() {

    conversationsList.textContent = "Loading conversations...";

    try {

        const { data: { user }, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !user) {
    throw new Error("Please log in again.");
}

        const { data: memberships, error: memberError } =
            await supabaseClient
                .from("conversation_members")
                .select("conversation_id, user_id")
                .eq("user_id", user.id);

        if (memberError) throw memberError;

        if (!memberships || memberships.length === 0) {
            conversationsList.textContent = "No conversations yet.";
            return;
        }

        const conversationIds =
            memberships.map(item => item.conversation_id);
            
            
     


        const { data: conversations, error: conversationError } =
            await supabaseClient
                .from("conversations")
                .select("id, updated_at")
                .in("id", conversationIds)
                .order("updated_at", { ascending: false });

        if (conversationError) throw conversationError;

        conversationsList.innerHTML = "";

        for (const conversation of conversations || []) {

            const { data: participants, error: participantError } =
                await supabaseClient
                    .from("conversation_members")
                    .select("user_id")
                    .eq("conversation_id", conversation.id);

            if (participantError) throw participantError;

            const otherUser = participants?.find(
                item => item.user_id !== user.id
            );

            if (!otherUser) continue;
                  
                  // GET THE OTHER USER'S PUBLIC PROFILE
const { data: profiles, error: profileError } =
    await supabaseClient.rpc(
        "get_public_profiles",
        {
            p_user_id: otherUser.user_id
        }
    );

if (profileError) throw profileError;

const profile = profiles?.[0] || null;
             

    // CREATE CONVERSATION CARD
const card = document.createElement("div");
card.className = "conversation-item";

// GET USER NAME
const fullName = profile
    ? `${profile.first_name || ""} ${profile.last_name || ""}`.trim()
    : "";

const displayName = fullName || "OQAVIRA User";

// CREATE PROFILE INITIALS
const avatar = document.createElement("div");
avatar.className = "conversation-avatar";

avatar.textContent = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map(name => name.charAt(0).toUpperCase())
    .join("");

// CREATE DETAILS AREA
const details = document.createElement("div");
details.className = "conversation-details";

// USER NAME
const name = document.createElement("strong");
name.className = "conversation-name";
name.textContent = displayName;

// SHORT DATE
const date = document.createElement("small");
date.className = "conversation-time";

const conversationDate = new Date(conversation.updated_at);
const today = new Date();

date.textContent =
    conversationDate.toDateString() === today.toDateString()
        ? conversationDate.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
        })
        : conversationDate.toLocaleDateString([], {
            day: "numeric",
            month: "short"
        });
        
        
        // CALCULATE UNREAD MESSAGES
const { data: unreadMessages, error: unreadError } =
    await supabaseClient
        .from("messages")
        .select("id")
        .eq("conversation_id", conversation.id)
        .neq("sender_id", user.id)
        .is("deleted_at", null);

if (unreadError) throw unreadError;

const { data: readMessages, error: readError } =
    await supabaseClient
        .from("message_reads")
        .select("message_id")
        .eq("conversation_id", conversation.id)
        .eq("user_id", user.id);

if (readError) throw readError;

const readMessageIds = new Set(
    (readMessages || []).map(item => item.message_id)
);

const unreadCount = (unreadMessages || []).filter(
    item => !readMessageIds.has(item.id)
).length;
               
// ASSEMBLE CARD

// CREATE UNREAD MESSAGE BADGE
if (unreadCount > 0) {
    const unreadBadge = document.createElement("span");

    unreadBadge.className = "unread-count";
    unreadBadge.textContent =
        unreadCount > 99 ? "99+" : unreadCount;

    unreadBadge.style.background = "#d4a72c";
    unreadBadge.style.color = "#ffffff";
    unreadBadge.style.borderRadius = "50%";
    unreadBadge.style.padding = "3px 7px";
    unreadBadge.style.fontSize = "12px";
    unreadBadge.style.fontWeight = "bold";
    unreadBadge.style.marginLeft = "8px";

    details.append(name, date, unreadBadge);
} else {
    details.append(name, date);
}

card.dataset.conversationId = conversation.id;
card.dataset.otherUserId = otherUser.user_id;
card.dataset.displayName = displayName;
card.dataset.unread = String(unreadCount);

card.append(avatar, details);

// OPEN SELECTED CONVERSATION
card.style.cursor = "pointer";


card.addEventListener("click", () => {
    openPrivateChat(
        conversation.id,
        displayName,
        otherUser.user_id
    );
});


// ADD CARD TO INBOX
conversationsList.appendChild(card);

// CLOSE THE CONVERSATION LOOP
}
if (!conversationsList.children.length) {
    conversationsList.textContent = "No conversations yet.";
}

    } catch (error) {

        console.error("Messages loading error:", error);
        conversationsList.textContent =
            "Unable to load conversations: " + error.message;
    }
}



openMessagesBtn?.addEventListener("click", () => {
dashboard.classList.add("messages-open");

    dashboardGrid.classList.add("hidden");
    dashboardWelcome.classList.add("hidden");
    messagesSection.classList.remove("hidden");

    loadConversations();
    oqaviraStartInboxRealtime();
});


backFromMessages?.addEventListener("click", () => {

document.body.classList.remove("oq-chat-screen-open");




dashboard.classList.remove("messages-open");

    messagesSection.classList.add("hidden");
    dashboardGrid.classList.remove("hidden");
    dashboardWelcome.classList.remove("hidden");

});



/* =================================
   FIND USERS AND START CONVERSATIONS
================================= */

const newMessageBtn =
    document.getElementById("newMessageBtn");

const newMessagePanel =
    document.getElementById("newMessagePanel");

const messageUserSearch =
    document.getElementById("messageUserSearch");

const messageUserResults =
    document.getElementById("messageUserResults");

newMessageBtn?.addEventListener("click", () => {
    newMessagePanel.classList.toggle("hidden");
});

messageUserSearch?.addEventListener("input", async () => {

    const searchTerm = messageUserSearch.value.trim();

    messageUserResults.replaceChildren();

    if (searchTerm.length < 2) {
        messageUserResults.textContent =
            "Enter at least 2 characters.";
        return;
    }

    messageUserResults.textContent = "Searching...";

    try {

       const { data, error } = await supabaseClient.rpc(
    "search_oqavira_users",
    {
        search_term: searchTerm
    }
);
      
      

        if (error) throw error;

        messageUserResults.replaceChildren();

        if (!data || data.length === 0) {
            messageUserResults.textContent = "No users found.";
            return;
        }

        data.forEach(profile => {

            const button = document.createElement("button");
            button.type = "button";
            button.className = "conversation-item";
            button.dataset.userId = profile.user_id || "";





            // User information
            const info = document.createElement("div");
            info.className = "user-search-info";

            const name = document.createElement("span");
            name.className = "user-search-name";
            name.textContent =
                `${profile.first_name || ""} ${profile.last_name || ""}`.trim()
                || "OQAVIRA User";

            
            const username = document.createElement("span");
username.className = "user-search-username";

if (profile.username) {
    username.textContent =
        `@${profile.username.replace(/^@/, "")}`;
}
            // Avatar with initials fallback
            const avatar = document.createElement("div");
            avatar.className = "user-search-avatar";

            const initials = document.createElement("span");
            initials.className = "user-search-initials";
            initials.textContent = name.textContent
                .split(/\s+/)
                .slice(0, 2)
                .map(word => word.charAt(0).toUpperCase())
                .join("");

            avatar.appendChild(initials);

            if (profile.profile_image) {
                const image = document.createElement("img");
                image.src = profile.profile_image;
                image.alt = "";
                image.className = "user-search-photo";

                image.onerror = () => image.remove();
                avatar.appendChild(image);
            }

            info.appendChild(name);

if (profile.username) {
    info.appendChild(username);
}
            button.append(avatar, info);
            

            
            
        
            button.addEventListener("click", async () => {

                button.disabled = true;
                button.textContent = "Starting conversation...";

                try {

                    const { data: conversationId, error } =
                        await supabaseClient.rpc(
                            "create_private_conversation",
                            {
                                p_recipient_id: profile.user_id
                            }
                        );


                  
              if (error) throw error;

if (!conversationId) {
    throw new Error("Conversation could not be created.");
}
                   
                   
                   const displayName =
    `${profile.first_name || ""} ${profile.last_name || ""}`.trim()
    || "OQAVIRA User";
    
newMessagePanel.classList.add("hidden");
messageUserSearch.value = "";
messageUserResults.replaceChildren();

await loadConversations();

openPrivateChat(
    conversationId,
    displayName,
    profile.user_id
);
                } catch (error) {

                    console.error("Conversation error:", error);
                    alert(error.message);

                    button.disabled = false;
                    button.textContent =
                        `${profile.first_name || ""} ${profile.last_name || ""}`.trim();

              }

            });

            messageUserResults.appendChild(button);

        });

    } catch (error) {

        console.error("User search error:", error);
        messageUserResults.textContent = error.message;

    }

});






// OQAVIRA COMMUNITY IMAGE PREVIEW

const communityImageInput =
    document.getElementById("communityImageInput");

const communityImagePreview =
    document.getElementById("communityImagePreview");

const communityPreviewImage =
    document.getElementById("communityPreviewImage");

const removeCommunityImage =
    document.getElementById("removeCommunityImage");

// SHOW IMAGE PREVIEW
communityImageInput?.addEventListener("change", () => {

    const imageFile = communityImageInput.files[0];

    if (!imageFile) return;

    if (!imageFile.type.startsWith("image/")) {
        alert("Please select a valid image.");
        communityImageInput.value = "";
        return;
    }

    if (imageFile.size > 5 * 1024 * 1024) {
        alert("Image must not exceed 5MB.");
        communityImageInput.value = "";
        return;
    }

    const imageURL = URL.createObjectURL(imageFile);

    communityPreviewImage.src = imageURL;

    communityImagePreview.classList.remove("hidden");

});

// REMOVE SELECTED IMAGE
removeCommunityImage?.addEventListener("click", () => {

    communityImageInput.value = "";
    communityPreviewImage.src = "";

    communityImagePreview.classList.add("hidden");

});




// OQAVIRA COMMUNITY: PUBLISH POST

const publishCommunityPost =
    document.getElementById("publishCommunityPost");

publishCommunityPost?.addEventListener("click", async () => {

    const content =
        document.getElementById("communityPostContent").value.trim();

    const imageInput =
        document.getElementById("communityImageInput");

    const imageFile = imageInput.files[0];

    const message =
        document.getElementById("communityMessage");

    if (!content && !imageFile) {
        message.textContent = "Write something or select a picture.";
        return;
    }

    if (imageFile) {
        if (!imageFile.type.startsWith("image/")) {
            message.textContent = "Please select a valid image.";
            return;
        }

        if (imageFile.size > 5 * 1024 * 1024) {
            message.textContent = "Image must not exceed 5MB.";
            return;
        }
    }

    publishCommunityPost.disabled = true;
    message.textContent = "Publishing your post...";

    try {

        const { data: { user }, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !user) {
            throw new Error("Please log in before publishing.");
        }

        let imageUrl = null;

        // UPLOAD IMAGE IF SELECTED
        if (imageFile) {

            const extension =
                imageFile.type.split("/")[1] === "jpeg"
                    ? "jpg"
                    : imageFile.type.split("/")[1];

            const filePath =
                `${user.id}/${Date.now()}.${extension}`;

            const { error: uploadError } =
                await supabaseClient.storage
                    .from("community-image")
                    .upload(filePath, imageFile);

            if (uploadError) throw uploadError;

            const { data: publicUrlData } =
                supabaseClient.storage
                    .from("community-image")
                    .getPublicUrl(filePath);

            imageUrl = publicUrlData.publicUrl;
        }

        // SAVE POST IN DATABASE
        const { error: postError } =
            await supabaseClient
                .from("posts")
                .insert({
                    user_id: user.id,
                    content: content,
                    image_url: imageUrl
                });

        if (postError) throw postError;

        document.getElementById("communityPostContent").value = "";
        imageInput.value = "";

        message.textContent = "Your post was published successfully!";

    } catch (error) {

        console.error("Community publishing error:", error);
        message.textContent = error.message;

    } finally {

        publishCommunityPost.disabled = false;

    }

});

document.querySelectorAll("[data-dashboard]")
    .forEach(button => {

        button.addEventListener("click", () => {

            const section = button.dataset.dashboard;

            if (section === "services") {

                dashboardGrid.classList.add("hidden");
                dashboardWelcome.classList.add("hidden");

                servicesMarketplace.classList.remove("hidden");

                initializeServicesMap();
                loadServices();

            } else if (section === "jobs") {

                dashboardGrid.classList.add("hidden");
                dashboardWelcome.classList.add("hidden");

                getElement("jobsMarketplace")
                    .classList.remove("hidden");
loadJobs();
            } else if (section === "business") {

                openBusinessSection();

            } else {

                alert(
                    "OQAVIRA " + section +
                    " is being prepared."
                );

            }

        });

    });



// BACK TO DASHBOARD

document.getElementById("backToDashboard")
    ?.addEventListener("click", () => {

        servicesMarketplace.classList.add("hidden");
        dashboardGrid.classList.remove("hidden");
        dashboardWelcome.classList.remove("hidden");

        addServiceCard.classList.add("hidden");

    });
    
    
// BACK FROM JOBS MARKETPLACE

// OPEN EMPLOYER APPLICANTS DASHBOARD
addClickListener("openEmployerApplicantsBtn", () => {

    dashboardGrid.classList.add("hidden");
    dashboardWelcome.classList.add("hidden");

    getElement("employerApplicantsDashboard")
        .classList.remove("hidden");

    loadEmployerApplications();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});

// BACK FROM EMPLOYER APPLICANTS DASHBOARD

// OPEN JOB SEEKER'S APPLICATIONS
addClickListener("openMyApplicationsBtn", () => {

    dashboardGrid.classList.add("hidden");
    dashboardWelcome.classList.add("hidden");

    getElement("myApplicationsSection")
        .classList.remove("hidden");

    loadMyApplications();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});

// BACK FROM MY APPLICATIONS
addClickListener("backFromMyApplications", () => {

    getElement("myApplicationsSection")
        .classList.add("hidden");

    dashboardGrid.classList.remove("hidden");
    dashboardWelcome.classList.remove("hidden");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});

addClickListener("backFromApplicants", () => {

    getElement("employerApplicantsDashboard")
        .classList.add("hidden");

    dashboardGrid.classList.remove("hidden");
    dashboardWelcome.classList.remove("hidden");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});







addClickListener("backFromJobs", () => {

    getElement("jobsMarketplace")
        .classList.add("hidden");

    getElement("jobPostFormCard")
        .classList.add("hidden");

    getElement("jobDetailsCard")
        .classList.add("hidden");

    dashboardGrid.classList.remove("hidden");
    dashboardWelcome.classList.remove("hidden");

});

 // OPEN JOB POSTING FORM
addClickListener("openJobPostForm", () => {

    getElement("jobPostFormCard")
        .classList.remove("hidden");

    getElement("jobPostFormCard")
        .scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

});


// CANCEL JOB POSTING
addClickListener("cancelJobPost", () => {

    getElement("jobPostFormCard")
        .classList.add("hidden");

});


// SHOW CUSTOM JOB CATEGORY WHEN OTHER IS SELECTED
getElement("jobCategory")?.addEventListener("change", () => {

    const isOther =
        getElement("jobCategory").value === "Other";

    const otherGroup =
        getElement("jobCategoryOtherGroup");

    const otherInput =
        getElement("jobCategoryOther");

    otherGroup.classList.toggle("hidden", !isOther);
    otherInput.required = isOther;

    if (!isOther) {
        otherInput.value = "";
    }

});


// SUBMIT JOB FOR ADMIN REVIEW
getElement("jobPostForm")
    ?.addEventListener("submit", async (event) => {

        event.preventDefault();

        const form = event.currentTarget;
        const message = getElement("jobPostMessage");
        const submitButton = form.querySelector(
            'button[type="submit"]'
        );

        message.textContent = "";

        try {

            const { data: authData, error: authError } =
                await supabaseClient.auth.getUser();

            if (authError) throw authError;

            const user = authData.user;

            if (!user) {
                throw new Error("Please sign in first.");
            }

            const title = getElement("jobTitle").value.trim();
            
        
const selectedCategory =
    getElement("jobCategory").value;

const customCategory =
    getElement("jobCategoryOther").value.trim();

const finalCategory =
    selectedCategory === "Other"
        ? customCategory
        : selectedCategory;

if (!finalCategory) {
    throw new Error("Please specify the job category.");
}
  

            
            const description =
                getElement("jobDescription").value.trim();

            if (!title || !description) {
                throw new Error(
                    "Please enter the job title and description."
                );
            }

            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = "Submitting...";
            }

            const salaryMin =
                getElement("jobSalaryMin").value;

            const salaryMax =
                getElement("jobSalaryMax").value;

            const deadline =
                getElement("jobDeadline").value;

            const jobData = {
                employer_id: user.id,
                title,
                description,               
                    category: finalCategory,
                job_type:
                    getElement("jobType").value,

                workplace_type:
                    getElement("jobWorkplaceType").value,

                location:
                    getElement("jobLocation").value.trim(),

                responsibilities:
                    getElement("jobResponsibilities").value.trim(),

                requirements:
                    getElement("jobRequirements").value.trim(),

                salary_min:
                    salaryMin === "" ? null : Number(salaryMin),

                salary_max:
                    salaryMax === "" ? null : Number(salaryMax),

                salary_currency: "NGN",

                application_deadline:
                    deadline || null,

                status: "pending"
            };

            if (
                salaryMin !== "" &&
                salaryMax !== "" &&
                Number(salaryMin) > Number(salaryMax)
            ) {
                throw new Error(
                    "Minimum salary cannot exceed maximum salary."
                );
            }

            const { error } = await supabaseClient
                .from("job_listings")
                .insert(jobData);

            if (error) throw error;

            message.textContent =
                "Job submitted successfully! Waiting for admin approval.";

            form.reset();

            getElement("jobPostFormCard")
                .classList.add("hidden");

        } catch (error) {

            console.error("Job submission error:", error);

            message.textContent =
                error.message || "Unable to submit job.";

        } finally {

            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent =
                    "Submit Job for Review";
            }

        }

    });
    

// OPEN ADD SERVICE FORM

document.getElementById("openAddService")
    ?.addEventListener("click", () => {

        addServiceCard.classList.remove("hidden");

    });


// CANCEL ADD SERVICE FORM

document.getElementById("cancelAddService")
    ?.addEventListener("click", () => {

        addServiceCard.classList.add("hidden");

    });
    

/* =====================================================
   21. FOOTER YEAR
===================================================== */

const currentYear = getElement("currentYear");

if (currentYear) {

    currentYear.textContent =
        new Date().getFullYear();

}








// CAPTURE PROVIDER GPS LOCATION
const captureProviderLocationBtn =
    document.getElementById("captureProviderLocationBtn");

if (captureProviderLocationBtn) {

    captureProviderLocationBtn.addEventListener("click", function () {

        const status = document.getElementById("providerLocationStatus");
        const latitudeInput = document.getElementById("providerLatitude");
        const longitudeInput = document.getElementById("providerLongitude");

        if (!navigator.geolocation) {
            status.textContent = "Location is not supported by your browser.";
            return;
        }

        status.textContent = "Getting your location...";

        navigator.geolocation.getCurrentPosition(

            function (position) {

                latitudeInput.value = position.coords.latitude;
                longitudeInput.value = position.coords.longitude;
                
                const gpsDebug =
    document.getElementById("providerGPSDebug");

if (gpsDebug) {
    gpsDebug.textContent =
        "GPS: " +
        latitudeInput.value +
        ", " +
        longitudeInput.value;
}
                
                console.log("Provider latitude:", latitudeInput.value);
console.log("Provider longitude:", longitudeInput.value);

                status.textContent = "Location captured successfully!";

            },

            function (error) {

                if (error.code === 1) {
                    status.textContent = "Location permission was denied. Please allow location access.";
                } else if (error.code === 2) {
                    status.textContent = "Your location is unavailable. Try again.";
                } else {
                    status.textContent = "Location request timed out. Try again.";
                }

            },

            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }

        );

    });

}



/* =========================================
   OQAVIRA SERVICES MARKETPLACE
========================================= */

// Get Services HTML elements
const addServiceForm =
    document.getElementById("addServiceForm");

const servicesList =
    document.getElementById("servicesList");

const serviceSearch =
    document.getElementById("serviceSearch");

const serviceCategoryFilter =
    document.getElementById("serviceCategoryFilter");

const serviceFormMessage =
    document.getElementById("serviceFormMessage");

let availableServices = [];


// CUSTOMER LOCATION FILTER
let customerLatitude = null;
let customerLongitude = null;
let selectedLocationCity = "";
let selectedLocationArea = "";
let locationSearchMode = "all";



// DISPLAY FORMdocument
function showServiceMessage(message, type) {
    serviceFormMessage.textContent = message;
    serviceFormMessage.className = type;
}


// LOAD SERVICES FROM SUPABASE
async function loadServices() {

    servicesList.textContent = "Loading services...";

    const { data, error } = await supabaseClient
        .from("services")
        .select("id, provider_id, title, description, category, price, city, state, latitude, longitude")    
        .eq("is_active", true)
        .eq("is_verified", true)
        .order("created_at", { ascending: false });

    if (error) {

        console.error("Services loading error:", error);

        servicesList.textContent =
            "Unable to load services. Please try again.";

        return;
    }

    availableServices = data || [];

displayServices();

updateServicesMap();

}

// LOAD APPROVED JOBS FROM SUPABASE
let availableJobs = [];

async function loadJobs() {

    const jobsList = getElement("jobsList");

    if (!jobsList) return;

    jobsList.textContent = "Loading available jobs...";

    const { data, error } = await supabaseClient
        .from("job_listings")
        .select(`
            id,
            title,
            description,
            category,
            job_type,
            workplace_type,
            location,
            salary_min,
            salary_max,
            salary_currency,
            application_deadline,
            created_at,
responsibilities,
requirements
                
        `)
        .eq("status", "approved")
        .order("created_at", { ascending: false });

    if (error) {

        console.error("Jobs loading error:", error);

        jobsList.textContent =
            "Unable to load jobs. Please try again.";

        return;
    }

    availableJobs = data || [];

    displayJobs();
}

async function loadMyApplications() {

    const list = getElement("myApplicationsList");
    const message = getElement("myApplicationsMessage");

    if (!list) return;

    list.textContent = "Loading your applications...";

    if (message) message.textContent = "";

    try {

        // Get the logged-in job seeker
        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
            throw new Error("Please log in again.");
        }

        // Get only this user's applications
        const { data: applications, error: applicationsError } =
            await supabaseClient
                .from("job_applications")
                .select(`
                    id,
                    job_id,
                    applicant_id,
                    status,
                    created_at,
                    conversation_id
                `)
                .eq("applicant_id", user.id)
                .order("created_at", { ascending: false });

        if (applicationsError) throw applicationsError;

        list.replaceChildren();

        if (!applications || applications.length === 0) {
            list.textContent =
                "You have not submitted any job applications yet.";
            return;
        }

        // Get the related job listings
        const jobIds = [
            ...new Set(applications.map(app => app.job_id))
        ];

        const { data: jobs, error: jobsError } =
            await supabaseClient
                .from("job_listings")
                .select("id, title, employer_id")
                .in("id", jobIds);

        if (jobsError) throw jobsError;

        const jobMap = {};

        (jobs || []).forEach(job => {
            jobMap[job.id] = job;
        });

        // Get employer profiles
        const employerIds = [
            ...new Set(
                (jobs || []).map(job => job.employer_id)
            )
        ];

        let profiles = [];

        if (employerIds.length > 0) {

            const { data, error } =
                await supabaseClient
                    .from("profiles")
                    .select("user_id, first_name, last_name")
                    .in("user_id", employerIds);

            if (error) throw error;

            profiles = data || [];
        }

        const employerMap = {};

        profiles.forEach(profile => {
            employerMap[profile.user_id] =
                `${profile.first_name || ""} ${profile.last_name || ""}`.trim();
        });

        // Display applications
        applications.forEach(app => {

            const job = jobMap[app.job_id];

            const card = document.createElement("article");
            card.className = "job-card";

            const title = document.createElement("h3");
            title.textContent = job?.title || "Job listing unavailable";

            const employer = document.createElement("p");
            employer.textContent =
                "Employer: " +
                (employerMap[job?.employer_id] || "Employer");

            const status = document.createElement("p");
            status.textContent =
                "Status: " + (app.status || "Submitted");

            const date = document.createElement("p");
            date.textContent =
                "Applied: " +
                new Date(app.created_at).toLocaleDateString();

            card.append(title, employer, status, date);

            // Open an existing application conversation
            if (app.conversation_id) {

                const messageButton =
                    document.createElement("button");

                messageButton.type = "button";
                messageButton.className = "btn btn-outline";
                messageButton.textContent = "Message Employer";

                messageButton.addEventListener("click", async () => {

                    if (!job?.employer_id) return;

                    openPrivateChat(
                        app.conversation_id,
                        employerMap[job.employer_id] || "Employer",
                        job.employer_id
                    );

                });

                card.appendChild(messageButton);
            }

            list.appendChild(card);

        });

    } catch (error) {

        console.error("My applications error:", error);

        list.textContent =
            "Unable to load your applications.";

        if (message) {
            message.textContent =
                error.message || "Please try again.";
        }

    }

}


// LOAD EMPLOYER APPLICATIONS
async function loadEmployerApplications() {

    const list = getElement("employerApplicationsList");
    const message = getElement("employerApplicationsMessage");

    if (!list) return;

    list.textContent = "Loading applications...";

    try {

        // Get logged-in employer
        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
            throw new Error("Please log in again.");
        }

        // Get jobs belonging to this employer
        const { data: jobs, error: jobsError } =
            await supabaseClient
                .from("job_listings")
                .select("id, title")
                .eq("employer_id", user.id);

        if (jobsError) throw jobsError;

        if (!jobs || jobs.length === 0) {
            list.textContent = "You have not posted any jobs yet.";
            return;
        }

        const jobIds = jobs.map(job => job.id);

        const jobTitles = {};

        jobs.forEach(job => {
            jobTitles[job.id] = job.title;
        });

        // Get applications for those jobs
        const { data: applications, error: applicationsError } =
            await supabaseClient
                .from("job_applications")
                .select(`
                    id,
                    job_id,
                    applicant_id,
                    cover_letter,
                    resume_url,
                    status,
                    created_at
                `)
                .in("job_id", jobIds)
                .order("created_at", { ascending: false });

        if (applicationsError) throw applicationsError;

        const applicationRows = applications || [];

        // Update dashboard statistics
        getElement("totalJobApplications").textContent =
            applicationRows.length;

        getElement("reviewingJobApplications").textContent =
            applicationRows.filter(app =>
                app.status === "reviewing"
            ).length;

        getElement("shortlistedJobApplications").textContent =
            applicationRows.filter(app =>
                app.status === "shortlisted"
            ).length;

        list.replaceChildren();

        if (applicationRows.length === 0) {
            list.textContent = "No applications received yet.";
            if (message) message.textContent = "";
            return;
        }

        // Get applicant profile information
        const applicantIds = [
            ...new Set(
                applicationRows.map(app => app.applicant_id)
            )
        ];

        const { data: profiles, error: profilesError } =
            await supabaseClient
                .from("profiles")
                .select("user_id, first_name, last_name")
                .in("user_id", applicantIds);

        if (profilesError) throw profilesError;

        const profileMap = {};

        (profiles || []).forEach(profile => {
            profileMap[profile.user_id] =
                `${profile.first_name || ""} ${profile.last_name || ""}`.trim();
        });

        // Display each application
        applicationRows.forEach(app => {

            const card = document.createElement("article");
            card.className = "job-card";

            const name = document.createElement("h3");
            name.textContent =
                profileMap[app.applicant_id] || "Applicant";

            const job = document.createElement("p");
            job.textContent =
                "Job: " + (jobTitles[app.job_id] || "Unknown job");

            const status = document.createElement("p");
            status.textContent =
                "Status: " + (app.status || "Submitted");

            const coverLetter = document.createElement("p");
            coverLetter.textContent =
                app.cover_letter || "No cover letter provided.";
 
 
// CREATE IN-APP CV VIEWER
if (app.resume_url) {

    const cvButton = document.createElement("button");
    cvButton.type = "button";
    cvButton.className = "btn btn-outline";
    cvButton.textContent = "View Applicant CV";

    cvButton.addEventListener("click", async () => {

        cvButton.disabled = true;
        cvButton.textContent = "Opening CV...";

        let viewer = null;

        try {


// Identify the actual document format
const filePath = app.resume_url
    .split("?")[0]
    .toLowerCase();

const extension = filePath.split(".").pop();

// Only allow PDF and DOCX files
if (!["pdf", "docx"].includes(extension)) {
    throw new Error(
        "Unsupported CV format. Please upload a PDF or DOCX file."
    );
}



            
            // Retrieve the private CV into memory
            const { data: fileData, error } =
                await supabaseClient.storage
                    .from("job-cvs")
                    .download(app.resume_url);

            if (error) throw error;

            if (!fileData) {
                throw new Error("CV file could not be retrieved.");
            }
            
// Check the actual file signature
const fileBytes = new Uint8Array(
    await fileData.slice(0, 8).arrayBuffer()
);

const isPDF =
    fileBytes[0] === 0x25 &&
    fileBytes[1] === 0x50 &&
    fileBytes[2] === 0x44 &&
    fileBytes[3] === 0x46;

const isDOCX =
    fileBytes[0] === 0x50 &&
    fileBytes[1] === 0x4B;

if (isPDF) {
    // Confirm this is genuinely a PDF
} else if (isDOCX) {
    // Confirm this is genuinely a Word DOCX
} else {
    throw new Error(
        "This file is not a valid PDF or DOCX document."
    );
}

const documentType = isDOCX ? "docx" : "pdf";


            // Create viewer
            viewer = document.createElement("div");

            viewer.style.cssText = `
                position: fixed;
                inset: 0;
                z-index: 99999;
                background: rgba(0,0,0,0.9);
                display: flex;
                flex-direction: column;
                padding: 10px;
            `;

            const toolbar = document.createElement("div");

            toolbar.style.cssText = `
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 12px;
                background: white;
                border-radius: 8px 8px 0 0;
                flex-shrink: 0;
            `;

            const heading = document.createElement("strong");
            heading.textContent = "Applicant CV";

            const closeButton = document.createElement("button");
            closeButton.type = "button";
            closeButton.textContent = "✕ Close";

            closeButton.addEventListener("click", () => {
                viewer.remove();
            });

            const content = document.createElement("div");

            content.style.cssText = `
                flex: 1;
                overflow: auto;
                background: white;
                padding: 15px;
                color: #222;
            `;

            toolbar.append(heading, closeButton);
            viewer.append(toolbar, content);

            document.body.appendChild(viewer);

            // WORD DOCUMENT PREVIEW
           if (documentType === "docx"){

                if (!window.mammoth || !window.DOMPurify) {
                    throw new Error(
                        "Word preview libraries are not available."
                    );
                }

                const arrayBuffer = await fileData.arrayBuffer();

                const result = await window.mammoth.convertToHtml({
                    arrayBuffer: arrayBuffer
                });

                content.innerHTML = window.DOMPurify.sanitize(
                    result.value
                );

                content.style.lineHeight = "1.6";

            }

            // PDF DOCUMENT PREVIEW
            else if (documentType === "pdf") {

                if (!window.pdfjsLib) {
                    throw new Error(
                        "PDF viewer library is not available."
                    );
                }

                window.pdfjsLib.GlobalWorkerOptions.workerSrc =
                    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

                const buffer = await fileData.arrayBuffer();

                const pdf = await window.pdfjsLib.getDocument({
                    data: new Uint8Array(buffer)
                }).promise;

                for (let pageNumber = 1;
                     pageNumber <= pdf.numPages;
                     pageNumber++) {

                    const page = await pdf.getPage(pageNumber);

                    const viewport = page.getViewport({
                        scale: 1.2
                    });

                    const canvas = document.createElement("canvas");
                    const context = canvas.getContext("2d");

                    canvas.width = viewport.width;
                    canvas.height = viewport.height;

                    canvas.style.cssText = `
                        display: block;
                        width: 100%;
                        height: auto;
                        margin-bottom: 15px;
                        border: 1px solid #ddd;
                    `;

                    content.appendChild(canvas);

                    await page.render({
                        canvasContext: context,
                        viewport: viewport
                    }).promise;
                }
            }

        } catch (error) {

            console.error("CV viewer error:", error);

            if (viewer) {
                viewer.remove();
            }

            alert(
                error.message ||
                "Unable to open this CV. Please try again."
            );

        } finally {

            cvButton.disabled = false;
            cvButton.textContent = "View Applicant CV";

        }

    });

    card.appendChild(cvButton);

} else {

    const noCv = document.createElement("p");
    noCv.textContent = "No CV attached.";
    card.appendChild(noCv);

}

card.append(
    name,
    job,
    status,
    coverLetter
);







// MESSAGE APPLICANT
const messageButton = document.createElement("button");
messageButton.type = "button";

messageButton.style.background = "#D4AF37";
messageButton.style.color = "#0B1F3A";
messageButton.style.border = "none";
messageButton.style.borderRadius = "8px";
messageButton.style.padding = "11px 18px";
messageButton.style.fontWeight = "600";
messageButton.style.cursor = "pointer";


messageButton.textContent = "Message Applicant";

messageButton.addEventListener("click", async () => {

    messageButton.disabled = true;
    messageButton.textContent = "Opening conversation...";

    try {

        const { data: conversationId, error } =
            await supabaseClient.rpc(
                "create_job_application_conversation",
                {
                    p_application_id: app.id
                }
            );

        if (error) throw error;

        if (!conversationId) {
            throw new Error("Conversation could not be created.");
        }

        const applicantName =
            profileMap[app.applicant_id] || "Applicant";

        openPrivateChat(
            conversationId,
            applicantName,
            app.applicant_id
        );

        // Refresh inbox
        if (typeof loadConversations === "function") {
            await loadConversations();
        }

    } catch (error) {

        console.error(
            "Applicant conversation error:",
            error
        );

        alert(
            error.message ||
            "Unable to open applicant conversation."
        );

    } finally {

        messageButton.disabled = false;
        messageButton.textContent = "Message Applicant";

    }

});

card.appendChild(messageButton);

list.appendChild(card);

            
            
        });

        if (message) {
            message.textContent =
                "Applications loaded successfully.";
        }

    } catch (error) {

        console.error("Employer applications error:", error);

        list.textContent =
            "Unable to load applications: " + error.message;

        if (message) {
            message.textContent = "Please try again.";
        }

    }
}


let selectedJobForApplication = null;
// DISPLAY JOB LISTINGS
function displayJobs() {

    const jobsList = getElement("jobsList");

    if (!jobsList) return;

    jobsList.replaceChildren();

    const searchText =
        (getElement("jobSearchInput")?.value || "")
        .trim()
        .toLowerCase();

    const selectedCategory =
        getElement("jobCategoryFilter")?.value || "";

    const selectedLocation =
        (getElement("jobLocationFilter")?.value || "")
        .trim()
        .toLowerCase();

    const filteredJobs = availableJobs.filter(job => {

        const matchesSearch =
            !searchText ||
            job.title?.toLowerCase().includes(searchText) ||
            job.description?.toLowerCase().includes(searchText) ||
            job.category?.toLowerCase().includes(searchText);

        const matchesCategory =
            !selectedCategory ||
            job.category === selectedCategory;

        const matchesLocation =
            !selectedLocation ||
            job.location?.toLowerCase().includes(selectedLocation);

        return matchesSearch &&
            matchesCategory &&
            matchesLocation;
    });

    if (window.OqFilters) window.OqFilters.jobs(filteredJobs);

    if (filteredJobs.length === 0) {

        jobsList.textContent =
            "No approved jobs found.";

        return;
    }

    filteredJobs.forEach(job => {

        const card = document.createElement("div");
        card.className = "job-card";

        const title = document.createElement("h3");
        title.textContent = job.title;

        const category = document.createElement("p");
        category.textContent =
            job.category || "General";

        const details = document.createElement("p");
        details.textContent =
            (job.job_type || "Job")
            .replaceAll("_", " ") +
            " • " +
            (job.workplace_type || "onsite")
            .replaceAll("_", " ");

        const location = document.createElement("p");
        location.textContent =
            job.location || "Location not specified";

        const description = document.createElement("p");
        description.textContent =
            job.description || "";

        card.append(
            title,
            category,
            details,
            location,
            description
        );
        card.appendChild(makeShareBar("job", job));
        card.appendChild(makeReportButton("job", job.id, job.employer_id));
   
card.style.cursor = "pointer";

card.addEventListener("click", () => {
    selectedJobForApplication = job;
    const details = getElement("jobDetailsContent");

    details.replaceChildren();

    const fields = [
        ["Job Title", job.title],
        ["Category", job.category],
        ["Employment Type", job.job_type],
        ["Workplace", job.workplace_type],
        ["Location", job.location],
        ["Description", job.description],
        ["Responsibilities", job.responsibilities],
        ["Requirements", job.requirements],
        ["Salary", job.salary_min || job.salary_max
            ? `₦${job.salary_min || 0} - ₦${job.salary_max || 0}`
            : "Not specified"]
    ];

    fields.forEach(([label, value]) => {

        const item = document.createElement("p");
        item.textContent = `${label}: ${value || "Not specified"}`;

        details.appendChild(item);

    });

    getElement("jobDetailsCard").classList.remove("hidden");

    getElement("jobDetailsCard").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

});
     

        jobsList.appendChild(card);
    });
}


// ==========================================
// JOB APPLICATION SUBMISSION
// ==========================================

const jobApplicationForm = getElement("jobApplicationForm");

jobApplicationForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    const message = getElement("jobApplicationMessage");
    const coverLetter = getElement("jobCoverLetter")?.value.trim();
    const resumeFile = getElement("jobResume")?.files[0];

    const submitButton = jobApplicationForm.querySelector(
        'button[type="submit"]'
    );

    try {
        // 1. Check selected job
        if (!selectedJobForApplication) {
            throw new Error("Please select a job first.");
        }

        // 2. Check logged-in user
        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
            throw new Error("Please log in to apply.");
        }

        // 3. Validate CV
        if (!resumeFile) {
            throw new Error("Please upload your CV.");
        }

        const allowedTypes = [
            "application/pdf",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ];

        if (!allowedTypes.includes(resumeFile.type)) {
            throw new Error("Only PDF and DOCX files are allowed.");
        }

        if (resumeFile.size > 5 * 1024 * 1024) {
            throw new Error("Your CV must not exceed 5 MB.");
        }

        if (message) message.textContent = "Uploading your CV...";

        if (submitButton) submitButton.disabled = true;

        // 4. Create a unique CV filename
        const extension = resumeFile.name.split(".").pop().toLowerCase();

        const filePath =
            `${user.id}/${crypto.randomUUID()}.${extension}`;

        // 5. Upload CV to private Storage
        const { error: uploadError } = await supabaseClient
            .storage
            .from("job-cvs")
            .upload(filePath, resumeFile, {
                contentType: resumeFile.type,
                upsert: false
            });

        if (uploadError) {
    console.error("CV STORAGE UPLOAD FAILED:", uploadError);
    throw new Error("CV upload failed: " + uploadError.message);
}

        // 6. Save application in database
        const { error: applicationError } = await supabaseClient
            .from("job_applications")
            .insert({
                job_id: selectedJobForApplication.id,
                applicant_id: user.id,
                cover_letter: coverLetter || null,
                resume_url: filePath
            });

        if (applicationError) {
    console.error("JOB APPLICATION INSERT FAILED:", applicationError);
            // Remove uploaded CV if application saving fails
            await supabaseClient
                .storage
                .from("job-cvs")
                .remove([filePath]);

            throw applicationError;
        }

        // 7. Confirm successful application
        if (message) {
            message.textContent = "Application submitted successfully!";
        }

        jobApplicationForm.reset();

    } catch (error) {
        console.error("Job application error:", error);

        if (message) {
            message.textContent = error.message ||
                "Unable to submit your application.";
        }

    } finally {
        if (submitButton) submitButton.disabled = false;
    }
});

// JOB SEARCH FILTERS
addClickListener("searchJobsBtn", displayJobs);

getElement("jobSearchInput")
    ?.addEventListener("input", displayJobs);

getElement("jobCategoryFilter")
    ?.addEventListener("change", displayJobs);

getElement("jobLocationFilter")
    ?.addEventListener("input", displayJobs);
    


     
// CALCULATE DISTANCE BETWEEN CUSTOMER AND PROVIDER
function calculateDistance(lat1, lon1, lat2, lon2) {

    const earthRadius = 6371;

    const toRadians = degrees =>
        degrees * Math.PI / 180;

    const latitudeDifference =
        toRadians(lat2 - lat1);

    const longitudeDifference =
        toRadians(lon2 - lon1);

    const a =
        Math.sin(latitudeDifference / 2) ** 2 +
        Math.cos(toRadians(lat1)) *
        Math.cos(toRadians(lat2)) *
        Math.sin(longitudeDifference / 2) ** 2;

    const c =
        2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return earthRadius * c;
}


// OQAVIRA INTERACTIVE MAP
let servicesMap = null;
let providerMarkers = [];
let customerMarker = null;

function initializeServicesMap() {

    const mapElement = document.getElementById("servicesMap");

    if (!mapElement || !window.L) {
        console.error("Map container or Leaflet library not found.");
        return;
    }

    if (!servicesMap) {

        servicesMap = L.map("servicesMap").setView(
            [9.0820, 8.6753],
            6
        );

        L.tileLayer(
            "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
            {
                attribution: "&copy; OpenStreetMap contributors"
            }
        ).addTo(servicesMap);
    }

    setTimeout(() => servicesMap.invalidateSize(), 200);

    updateServicesMap();
}

function updateServicesMap() {

    if (!servicesMap) return;

    providerMarkers.forEach(marker => {
        servicesMap.removeLayer(marker);
    });

    providerMarkers = [];

    availableServices.forEach(service => {

        if (
            service.latitude == null ||
            service.longitude == null
        ) return;

        const marker = L.marker([
            Number(service.latitude),
            Number(service.longitude)
        ]).addTo(servicesMap);

        marker.bindPopup(
            "<strong>" + service.title + "</strong><br>" +
            service.category + "<br>" +
            service.city + ", " + service.state
        );

        providerMarkers.push(marker);
    });

    if (
        customerLatitude !== null &&
        customerLongitude !== null
    ) {

        if (customerMarker) {
            servicesMap.removeLayer(customerMarker);
        }

        customerMarker = L.marker([
            customerLatitude,
            customerLongitude
        ]).addTo(servicesMap);

        customerMarker.bindPopup("Your current location");

        servicesMap.setView([
            customerLatitude,
            customerLongitude
        ], 12);
    }
}
   
    
/* =====================================================
   ACTIVE DASHBOARD MANAGEMENT
===================================================== */

const activeDashboardSelect =
    document.getElementById("activeDashboardSelect");

const saveActiveDashboardBtn =
    document.getElementById("saveActiveDashboardBtn");

const activeDashboardStatus =
    document.getElementById("activeDashboardStatus");

const activeDashboardMessage =
    document.getElementById("activeDashboardMessage");

const dashboardRoleNames = {
    customer: "Customer",
    job_seeker: "Job Seeker",
    service_provider: "Service Provider",
    employer: "Employer",
    business_owner: "Business Owner",
    admin: "Admin"
};



async function loadActiveDashboard() {

    if (!activeDashboardSelect) return;

    try {

        const { data: { user }, error } =
            await supabaseClient.auth.getUser();

        if (error || !user) {
            throw new Error("Please log in again.");
        }

        const roles = await loadUserRoles(user);

        if (!roles.length) {
            throw new Error("No dashboard roles found.");
        }

        const profile = await loadUserProfile(user);

        let activeRole = profile?.active_role;

        if (!roles.includes(activeRole)) {

            activeRole = roles.includes("customer")
                ? "customer"
                : roles[0];
}
            

        activeDashboardSelect.innerHTML = "";

        roles.forEach(role => {

            const option = document.createElement("option");

            option.value = role;

            option.textContent =
                dashboardRoleNames[role] || role;

            activeDashboardSelect.appendChild(option);

        });

        activeDashboardSelect.value = activeRole;

        activeDashboardStatus.textContent =
            "Currently using: " +
            (dashboardRoleNames[activeRole] || activeRole);

    } catch (error) {

        console.error("Active dashboard error:", error);

        activeDashboardStatus.textContent =
            error.message || "Unable to load dashboard.";

    }

}

/* =====================================================
   ACTIVATE SELECTED DASHBOARD
===================================================== */

async function activateRoleDashboard(user, role) {

    // Hide other dashboard screens first
    [
        "adminDashboard",
        "providerDashboard",
        "employerApplicantsDashboard",
        "myApplicationsSection",
        "servicesMarketplace",
        "jobsMarketplace",
        "businessMarketplace"
    ].forEach(id => {
        document.getElementById(id)?.classList.add("hidden");
    });

    // Restore the main dashboard
    dashboard?.classList.remove("hidden");
    dashboardGrid?.classList.remove("hidden");
    dashboardWelcome?.classList.remove("hidden");

    // Confirm the role is still assigned and check its status
    const { data: roleRecords, error } = await supabaseClient
        .from("user_roles")
        .select("status, roles(name)")
        .eq("user_id", user.id);

    if (error) throw error;

    const assignedRole = (roleRecords || []).find(
        item => item.roles?.name === role
    );

    if (!assignedRole) {
        throw new Error("This role is not assigned to your account.");
    }

    // Admin: always verify with the database RPC
    if (role === "admin") {

        const { data, error: adminError } =
            await supabaseClient.rpc("is_admin");

        if (adminError) throw adminError;

        if (data !== true) {
            throw new Error("Admin access is not authorized.");
        }

        currentAdminUser = user;

        dashboardGrid?.classList.add("hidden");
        dashboardWelcome?.classList.add("hidden");

        adminDashboard?.classList.remove("hidden");

        await loadPendingServices();
        await loadTotalUsers();
        await loadPendingRoleRequests();
        await loadPendingProviderApplications();
        await loadPendingJobs();
        await loadPendingBusinesses();
        await loadAdminExtras();

        return;
    }

    // These roles require approval before dashboard access
    if (
        ["service_provider", "employer", "business_owner"]
            .includes(role) &&
        assignedRole.status !== "active"
    ) {
        throw new Error(
            "Your " +
            (dashboardRoleNames[role] || role) +
            " role is awaiting approval."
        );
    }

    // Service Provider
    if (role === "service_provider") {
        await openProviderDashboard();
        return;
    }

    // Employer
    if (role === "employer") {

        dashboardGrid?.classList.add("hidden");
        dashboardWelcome?.classList.add("hidden");

        document.getElementById("employerApplicantsDashboard")
            ?.classList.remove("hidden");

        await loadEmployerApplications();

        return;
    }

    // Job Seeker
    if (role === "job_seeker") {

        dashboardGrid?.classList.add("hidden");
        dashboardWelcome?.classList.add("hidden");

        document.getElementById("myApplicationsSection")
            ?.classList.remove("hidden");

        await loadMyApplications();

        return;
    }

    // Customer and Business Owner use the main dashboard
    if (role === "customer" || role === "business_owner") {
        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });
        return;
    }

    throw new Error("Unknown dashboard role.");
}




if (saveActiveDashboardBtn) {

    saveActiveDashboardBtn.addEventListener(
        "click",
        async function() {

            const selectedRole =
                activeDashboardSelect?.value;

            if (!selectedRole) return;

            saveActiveDashboardBtn.disabled = true;

            activeDashboardMessage.textContent =
                "Switching dashboard...";

            try {

                const { data: { user }, error } =
                    await supabaseClient.auth.getUser();

                if (error || !user) {
                    throw new Error("Please log in again.");
                   }


const roles = await loadUserRoles(user);

if (!roles.includes(selectedRole)) {
    throw new Error(
        "You do not have permission to use this dashboard."
    );
}

activeDashboardMessage.textContent =
    "Opening dashboard...";

await activateRoleDashboard(user, selectedRole);

// Save the preference only after dashboard activation succeeds
const { error: updateError } =
    await supabaseClient
        .from("profiles")
        .update({ active_role: selectedRole })
        .eq("user_id", user.id);

if (updateError) throw updateError;

activeDashboardMessage.textContent =
    "You are now using the " +
    (dashboardRoleNames[selectedRole] || selectedRole) +
    " dashboard.";

if (activeDashboardStatus) {
    activeDashboardStatus.textContent =
        "Currently using: " +
        (dashboardRoleNames[selectedRole] || selectedRole);
}
  }               catch (error) {

                console.error("Dashboard switch error:", error);

                activeDashboardMessage.textContent =
                    error.message || "Unable to switch dashboard.";

            } finally {

                saveActiveDashboardBtn.disabled = false;

            }

        }
    );

}

   
    

  
          
/* =====================================================
   MANAGE USER ROLES
===================================================== */

const currentRolesList =
    document.getElementById("currentRolesList");

const addRolesBtn =
    document.getElementById("addRolesBtn");

const roleManagementMessage =
    document.getElementById("roleManagementMessage");


async function displayUserRoles() {

    if (!currentRolesList) return;

    try {

        const { data: { user }, error } =
            await supabaseClient.auth.getUser();

        if (error || !user) {
            throw new Error("Please log in again.");
        }

        const roles = await loadUserRoles(user);

        currentRolesList.textContent =
            roles.length
                ? "Your current roles: " +
                  roles.map(role =>
                      role.replaceAll("_", " ")
                  ).join(", ")
                : "No roles assigned.";

        document.querySelectorAll(
            ".available-roles input[type='checkbox']"
        ).forEach(input => {

            input.checked = false;

            input.disabled = roles.includes(input.value);

        });

    } catch (error) {

        console.error("Role loading error:", error);

        currentRolesList.textContent =
            "Unable to load your roles.";

    }

}


if (addRolesBtn) {

    addRolesBtn.addEventListener("click", async function() {

        const selected = Array.from(
            document.querySelectorAll(
                ".available-roles input[type='checkbox']:checked"
            )
        ).map(input => input.value);

        if (!selected.length) {

            roleManagementMessage.textContent =
                "Please select at least one new role.";

            return;
        }

        addRolesBtn.disabled = true;
        addRolesBtn.textContent = "Saving...";

        try {

            const { data: { user }, error } =
                await supabaseClient.auth.getUser();

            if (error || !user) {
                throw new Error("Please log in again.");
            }

            const existingRoles = await loadUserRoles(user);

            const combinedRoles = [
                ...new Set([...existingRoles, ...selected])
            ];

            await saveUserRoles(user, combinedRoles);

            roleManagementMessage.textContent =
                "Your role request was submitted successfully.";

            await displayUserRoles();

        } catch (error) {

            console.error("Role update error:", error);

            roleManagementMessage.textContent =
                error.message || "Unable to update roles.";

        } finally {

            addRolesBtn.disabled = false;
            addRolesBtn.textContent = "Add Selected Roles";

        }

    });

}

          
          
          
          
          
          

// DISPLAY SERVICE LISTINGS
function displayServices() {

    servicesList.replaceChildren();

    const searchText =
        serviceSearch.value.trim().toLowerCase();

    const selectedCategory =
        serviceCategoryFilter.value;
        
       
        
        
      const selectedState =
    document.getElementById("locationState").value.trim().toLowerCase();

const selectedArea =
    document.getElementById("locationArea").value.trim().toLowerCase();  
        
        
        
        

    const filteredServices = availableServices.filter(service => {
const matchesCategory =
    !selectedCategory ||
    service.category === selectedCategory;
        const matchesSearch =
            service.title.toLowerCase().includes(searchText) ||
            service.description.toLowerCase().includes(searchText) ||
            service.city.toLowerCase().includes(searchText);

       
const matchesState =
    locationSearchMode !== "manual" ||
    !selectedState ||
    (service.state || "").trim().toLowerCase() === selectedState;

const matchesArea =
    locationSearchMode !== "manual" ||
    !selectedArea ||
    (service.city || "").trim().toLowerCase().includes(selectedArea);
// CHECK CUSTOMER LOCATION
let matchesLocation = true;

if (locationSearchMode === "nearby") {

    if (
        service.latitude == null ||
        service.longitude == null
    ) {
        matchesLocation = false;

    } else {

        const distance = calculateDistance(
            customerLatitude,
            customerLongitude,
            Number(service.latitude),
            Number(service.longitude)
        );

        matchesLocation = distance <= 25;
    }
}

return matchesSearch &&
       matchesCategory &&
       matchesState &&
       matchesArea &&
       matchesLocation;
       
});
if (window.OqFilters) window.OqFilters.services(filteredServices, locationSearchMode === "nearby" ? function (x) { return calculateDistance(customerLatitude, customerLongitude, Number(x.latitude), Number(x.longitude)); } : null);

// SHOW NEAREST PROVIDERS FIRST
if (locationSearchMode === "nearby" && !(window.OqFilters && window.OqFilters.hasSort())) {

    filteredServices.sort((a, b) => {

        const distanceA = calculateDistance(
            customerLatitude,
            customerLongitude,
            Number(a.latitude),
            Number(a.longitude)
        );

        const distanceB = calculateDistance(
            customerLatitude,
            customerLongitude,
            Number(b.latitude),
            Number(b.longitude)
        );

        return distanceA - distanceB;
    });
}


    if (filteredServices.length === 0) {

        servicesList.textContent =
            "No verified services found yet.";

        return;
    }

    filteredServices.forEach(service => {

        const card = document.createElement("article");
        card.className = "service-item";

        const title = document.createElement("h3");
        title.textContent = service.title;

        const category = document.createElement("p");
        category.textContent = "Category: " + service.category;

        const description = document.createElement("p");
        description.textContent = service.description;

        const location = document.createElement("p");
        location.textContent =
            service.city + ", " + service.state;
            
            
       
// DISPLAY DISTANCE FROM CUSTOMER
let distanceInfo = null;

if (
    locationSearchMode === "nearby" &&
    service.latitude != null &&
    service.longitude != null
) {

    const distance = calculateDistance(
        customerLatitude,
        customerLongitude,
        Number(service.latitude),
        Number(service.longitude)
    );

    distanceInfo = document.createElement("p");
    distanceInfo.className = "service-distance";

    distanceInfo.textContent =
        distance < 1
            ? Math.round(distance * 1000) + " m away"
            : distance.toFixed(1) + " km away";
}
     
            
            
            

        const price = document.createElement("p");
        price.className = "service-price";

        price.textContent =
            service.price === null
                ? "Price: Contact provider"
                : "₦" + Number(service.price).toLocaleString("en-NG");

   const requestButton = document.createElement("button");

requestButton.type = "button";
requestButton.textContent = "Request Service";
requestButton.className = "btn btn-primary";

requestButton.addEventListener("click", () => {
    openBookingForm(service);
});

card.append(
    title,
    category,
    description,
    location
);

if (window.OqBadge) title.after(window.OqBadge.slot(service.provider_id, { label: true }));

if (distanceInfo) {
    card.appendChild(distanceInfo);
}

card.append(
    price,
    requestButton
);
card.appendChild(makeShareBar("service", service));
card.appendChild(makeReportButton("service", service.id, service.provider_id));

        servicesList.appendChild(card);

    });

}


// SEARCH AND CATEGORY FILTERS
serviceSearch.addEventListener("input", displayServices);

serviceCategoryFilter.addEventListener("change", displayServices);

// OPEN SERVICE BOOKING FORM

        
     

// SELECTED SERVICE
let selectedService = null;

function openBookingForm(service) {

    selectedService = service;

    const bookingCard =
        document.getElementById("bookingFormCard");

    if (!bookingCard) {
        console.error("Booking form not found.");
        return;
    }

    bookingCard.classList.remove("hidden");

    bookingCard.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

}


// SUBMIT SERVICE BOOKING
document.getElementById("serviceBookingForm")
    .addEventListener("submit", async function(event) {

    event.preventDefault();

    if (!selectedService) {
        alert("Please select a service first.");
        return;
    }

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        alert("Please log in before requesting a service.");
        return;
    }

    const requestedDate =
        document.getElementById("bookingDate").value;

    const location =
        document.getElementById("bookingLocation").value.trim();

    const message =
        document.getElementById("bookingMessage").value.trim();

    const { error } = await supabaseClient
        .from("service_bookings")
        .insert({
            service_id: selectedService.id,
            customer_id: user.id,
            provider_id: selectedService.provider_id,
            requested_date: requestedDate || null,
            location: location,
            customer_message: message
        });

    if (error) {
        console.error("Booking error:", error);
        alert("Unable to submit booking. Please try again.");
        return;
    }

    alert("Your service request has been submitted successfully!");

    this.reset();

    document.getElementById("bookingFormCard")
        .classList.add("hidden");

    selectedService = null;

});
        
  // CANCEL SERVICE BOOKING
document.getElementById("cancelBookingBtn")
    .addEventListener("click", function() {

    document.getElementById("serviceBookingForm").reset();

    document.getElementById("bookingFormCard")
        .classList.add("hidden");

    selectedService = null;

});      
        
        
        
        
        
        
        
        
        


// SUBMIT A NEW SERVICE
addServiceForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    const submitButton =
        addServiceForm.querySelector('button[type="submit"]');

    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    showServiceMessage("", "");

    try {

        // CHECK THE SIGNED-IN USER
        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !userData.user) {

            throw new Error("Please log in before submitting a service.");

        }

        const user = userData.user;

        // GET FORM VALUES
        const title =
            document.getElementById("serviceTitle").value.trim();

        const category =
            document.getElementById("serviceCategory").value;

        const description =
            document.getElementById("serviceDescription").value.trim();

        const priceInput =
            document.getElementById("servicePrice").value.trim();

        const state =
            document.getElementById("serviceState").value.trim();

        const city =
            document.getElementById("serviceCity").value.trim();
            
            
            
    // GET PROVIDER GPS COORDINATES
const latitudeValue =
    document.getElementById("providerLatitude").value;

const longitudeValue =
    document.getElementById("providerLongitude").value;
const latitude =
    latitudeValue === "" ? null : Number(latitudeValue);

const longitude =
    longitudeValue === "" ? null : Number(longitudeValue);        
         
         console.log("Latitude before saving:", latitude);
console.log("Longitude before saving:", longitude);   
            
            alert(
    "GPS values being sent:\n" +
    "Latitude: " + latitude + "\n" +
    "Longitude: " + longitude
);
            
            
            
            
            

        const price =
            priceInput === "" ? null : Number(priceInput);

        if (
            !title ||
            !category ||
            !description ||
            !state ||
            !city
        ) {

            throw new Error("Please complete all required fields.");

        }

        if (
            price !== null &&
            (!Number.isFinite(price) || price < 0)
        ) {

            throw new Error("Please enter a valid price.");

        }

        // SAVE SERVICE TO SUPABASE
        const { data: insertedService, error: insertError } =
    await supabaseClient
    .from("services")
    .insert({
                provider_id: user.id,
                title: title,
                category: category,
                description: description,
                price: price,
                state: state,
                city: city,
                latitude: latitude,
               longitude: longitude, 
                is_active: true,
                is_verified: false
                
            })
            .select("id, latitude, longitude")
.single();
console.log("SAVED SERVICE RESULT:", insertedService);

        if (insertError) {

            throw insertError;

        }

        showServiceMessage(
            "Your service was submitted successfully! It is awaiting verification.",
            "success"
        );

        addServiceForm.reset();

        // Reload publicly available services
        await loadServices();

    } catch (error) {

        console.error("Service submission error:", error);

        showServiceMessage(
            error.message || "Something went wrong. Please try again.",
            "error"
        );

    } finally {

        submitButton.disabled = false;
        submitButton.textContent = "Submit Service";

    }

});

// LOAD TOTAL REGISTERED USERS
async function loadTotalUsers() {
    if (!totalUsersCount) return;

    totalUsersCount.textContent = "Loading...";

    try {
        const { data, error } = await supabaseClient
            .rpc("admin_total_users");

        if (error) throw error;

        totalUsersCount.textContent =
            Number(data).toLocaleString();

    } catch (error) {
        console.error("Total users error:", error);
        totalUsersCount.textContent = "Unavailable";
    }
}



// CUSTOMER: SEARCH BY STATE AND AREA
const searchLocationBtn =
    document.getElementById("searchLocationBtn");

if (searchLocationBtn) {
    searchLocationBtn.addEventListener("click", function () {

        const state =
            document.getElementById("locationState").value;

        const area =
            document.getElementById("locationArea").value.trim();

        const status =
            document.getElementById("locationStatus");

        if (!state && !area) {
            status.textContent =
                "Please select a state or enter an area.";
            return;
        }

        customerLatitude = null;
        customerLongitude = null;
        locationSearchMode = "manual";

        status.textContent =
    "Searching services in your selected location...";

displayServices();

status.textContent =
    "Search complete. Check the services listed below.";
            
            
            
            

                displayServices();
    });
}

// CUSTOMER: USE CURRENT LOCATION
const useCurrentLocationBtn =
    document.getElementById("useCurrentLocationBtn");

if (useCurrentLocationBtn) {

    useCurrentLocationBtn.addEventListener("click", function () {

        const status =
            document.getElementById("locationStatus");

        if (!navigator.geolocation) {
            status.textContent =
                "Your browser does not support location services.";
            return;
        }

        status.textContent = "Getting your current location...";

        navigator.geolocation.getCurrentPosition(

            function (position) {

                customerLatitude = position.coords.latitude;
                customerLongitude = position.coords.longitude;

                locationSearchMode = "nearby";

              status.textContent =
    "Location captured! Nearby services will be shown.";

displayServices();
updateServicesMap();

            },

            function (error) {

                if (error.code === 1) {
                    status.textContent =
                        "Location permission denied. You can search manually.";
                } else if (error.code === 2) {
                    status.textContent =
                        "Your location is unavailable. Try again.";
                } else {
                    status.textContent =
                        "Location request timed out. Try again.";
                }

            },

           
                {
    enableHighAccuracy: false,
    timeout: 60000,
    maximumAge: 30000
}

        );

    });

}

/* =====================================================
   21. OQAVIRA ADMIN DASHBOARD
===================================================== */

const adminEntry = document.getElementById("adminEntry");
const openAdminDashboard = document.getElementById("openAdminDashboard");
const adminDashboard = document.getElementById("adminDashboard");
const adminBackBtn = document.getElementById("adminBackBtn");
const pendingServiceCount = document.getElementById("pendingServiceCount");
const totalUsersCount = document.getElementById("totalUsersCount");

const pendingServicesList = document.getElementById("pendingServicesList");
const adminMessage = document.getElementById("adminMessage");

const pendingRoleRequestsList =
    document.getElementById("pendingRoleRequestsList");

const pendingRoleCount =
    document.getElementById("pendingRoleCount");

let currentAdminUser = null;

// ADMIN USER MANAGEMENT
const adminUserSearch =
    document.getElementById("adminUserSearch");

const adminUserSearchBtn =
    document.getElementById("adminUserSearchBtn");

const adminUsersList =
    document.getElementById("adminUsersList");

const adminUserCount =
    document.getElementById("adminUserCount");

const adminUserDetails =
    document.getElementById("adminUserDetails");

// SUSPENDED ACCOUNTS ELEMENTS
const adminSuspendedList =
    document.getElementById("adminSuspendedList");

const adminSuspendedCount =
    document.getElementById("adminSuspendedCount");
const refreshSuspendedAccountsBtn =
    document.getElementById("refreshSuspendedAccountsBtn");


// LOAD SUSPENDED ACCOUNTS
async function loadSuspendedAccounts() {
    if (!adminSuspendedList) return;

    adminSuspendedList.textContent =
        "Loading suspended accounts...";

    try {

        const { data, error } = await supabaseClient.rpc(
            "admin_list_suspended_accounts"
        );

        if (error) throw error;

        adminSuspendedList.replaceChildren();

        if (adminSuspendedCount) {
            adminSuspendedCount.textContent =
                `${data.length} Suspended`;
        }

        if (!data.length) {
            adminSuspendedList.textContent =
                "There are currently no suspended accounts.";
            return;
        }

        data.forEach(account => {

            const item = document.createElement("div");
            item.className = "admin-suspended-account";

            const name = [
                account.first_name,
                account.last_name
            ].filter(Boolean).join(" ") || "Unnamed user";

            const heading = document.createElement("h4");
            heading.textContent = name;

            const username = document.createElement("p");
            username.textContent =
                `Username: ${account.username || "Not set"}`;

            const status = document.createElement("p");
            status.textContent =
                `Status: ${account.account_status}`;

            const manageBtn = document.createElement("button");
            manageBtn.type = "button";
            manageBtn.className = "btn btn-gold";
            manageBtn.textContent = "Manage Account";

            manageBtn.addEventListener("click", async () => {

                if (!account.username) {
                    alert("This account has no username to search.");
                    return;
                }

                adminUserSearch.value = account.username;

                await searchAdminUsers();

                const matchingUser = [
                    ...adminUsersList.querySelectorAll("button")
                ].find(button =>
                    button.dataset.userId === account.user_id
                );

                if (matchingUser) {
                    matchingUser.click();
                }

            });

            item.append(
                heading,
                username,
                status,
                manageBtn
            );

            adminSuspendedList.appendChild(item);

        });

    } catch (error) {

        console.error("Suspended accounts loading error:", error);

        adminSuspendedList.textContent =
            error.message || "Unable to load suspended accounts.";

    }
}

// CONNECT REFRESH BUTTON
refreshSuspendedAccountsBtn?.addEventListener(
    "click",
    loadSuspendedAccounts
);

// LOAD SELECTED USER'S ROLE STATUSES
async function loadAdminUserRoles(userId) {
    adminUserDetails
        .querySelector(".admin-user-roles")
        ?.remove();
    const rolesContainer = document.createElement("div");
    rolesContainer.className = "admin-user-roles";

    const heading = document.createElement("h4");
    heading.textContent = "Role Management";

    const statusMessage = document.createElement("p");
    statusMessage.textContent = "Loading roles...";

    rolesContainer.append(heading, statusMessage);
    adminUserDetails.appendChild(rolesContainer);

    try {

        const { data, error } = await supabaseClient.rpc(
            "admin_get_user_roles",
            { p_user_id: userId }
        );

        if (error) throw error;

        rolesContainer.replaceChildren(heading);

        if (!data || !data.length) {
            const empty = document.createElement("p");
            empty.textContent = "No assigned roles found.";
            rolesContainer.appendChild(empty);
            return;
        }
// CONNECT REFRESH BUTTOn
        data.forEach(role => {

            const roleRow = document.createElement("div");
            roleRow.className = "admin-role-row";

            const roleInfo = document.createElement("p");
            roleInfo.textContent =
                `${role.role_name}: ${role.role_status}`;

            roleRow.appendChild(roleInfo);

            const reviewableRoles = [
                "service_provider",
                "employer",
                "business_owner"
            ];

            if (
                role.role_status === "pending" &&
                reviewableRoles.includes(role.role_name)
            ) {

                const approveBtn = document.createElement("button");
                approveBtn.type = "button";
                approveBtn.textContent = "Activate";
                approveBtn.className = "btn btn-gold";

                approveBtn.addEventListener("click", async () => {

                    await reviewRoleApplication({
                        user_id: userId,
                        role_name: role.role_name
                    }, "active");

                    await loadAdminUserRoles(userId);
                });

                const rejectBtn = document.createElement("button");
                rejectBtn.type = "button";
                rejectBtn.textContent = "Reject";
                rejectBtn.className = "btn btn-danger";

                rejectBtn.addEventListener("click", async () => {

                    await reviewRoleApplication({
                        user_id: userId,
                        role_name: role.role_name
                    }, "rejected");

                    await loadAdminUserRoles(userId);
                });

                roleRow.append(approveBtn, rejectBtn);
            }

            rolesContainer.appendChild(roleRow);
        });

    } catch (error) {

        console.error("Admin role loading error:", error);
        statusMessage.textContent =
            error.message || "Unable to load user roles.";
    }
}
async function searchAdminUsers() {

    if (!adminUsersList) return;

    const searchTerm = adminUserSearch?.value.trim() || "";

    adminUsersList.textContent = "Searching users...";
    adminUserDetails?.classList.add("hidden");

    if (adminUserSearchBtn) {
        adminUserSearchBtn.disabled = true;
    }

    try {

        const { data, error } = await supabaseClient.rpc(
            "admin_search_users",
            { p_search: searchTerm }
        );

        if (error) throw error;

        adminUsersList.replaceChildren();

        if (adminUserCount) {
            adminUserCount.textContent =
                `${data.length} Users`;
        }

        if (!data.length) {
            adminUsersList.textContent = "No users found.";
            return;
        }

        data.forEach(user => {

            const button = document.createElement("button");
            button.type = "button";
            button.className = "admin-user-result";
button.dataset.userId = user.user_id;
            const name = [
                user.first_name,
                user.last_name
            ].filter(Boolean).join(" ") || "Unnamed user";

            button.textContent =
                `${name} · ${user.username || "No username"}`;

            button.addEventListener("click", () => {
if (!adminUserDetails) return;

adminUserDetails.replaceChildren();
                
                const heading = document.createElement("h3");
                heading.textContent = name;

                const username = document.createElement("p");
                username.textContent =
                    `Username: ${user.username || "Not set"}`;
      const accountId = document.createElement("p");
accountId.textContent = `Account ID: ${user.user_id}`;              

   const activeRole = document.createElement("p");
activeRole.textContent =
    `Active role: ${user.active_role || "None"}`;

const roles = document.createElement("p");
roles.textContent =
    `Assigned roles: ${
        user.assigned_roles?.join(", ") || "None"
    }`;             

adminUserDetails.append(
    heading,
    username,
    accountId,
    activeRole,
    roles
);           adminUserDetails.classList.remove("hidden")




// ACCOUNT SUSPEND / RESTORE BUTTON

const accountActionBtn = document.createElement("button");

accountActionBtn.type = "button";
accountActionBtn.className = "btn btn-danger";
accountActionBtn.textContent = "Loading account status...";

adminUserDetails.appendChild(accountActionBtn);

let currentAccountStatus = null;

async function loadAccountStatus() {

    const { data, error } = await supabaseClient.rpc(
        "admin_get_account_status",
        {
            p_user_id: user.user_id
        }
    );

    if (error) throw error;

    currentAccountStatus = data;

    accountActionBtn.textContent =
        currentAccountStatus === "active"
            ? "Suspend Account"
            : "Restore Account";

    accountActionBtn.className =
        currentAccountStatus === "active"
            ? "btn btn-danger"
            : "btn btn-gold";
}



loadAccountStatus().catch(error => {
    console.error("Account status error:", error);
    accountActionBtn.textContent = "Unable to load status";
    accountActionBtn.disabled = true;
});


accountActionBtn.addEventListener("click", async () => {

    const newStatus =
        currentAccountStatus === "active"
            ? "suspended"
            : "active";

    let suspensionReason = "";

    if (newStatus === "suspended") {

        // REQUIRE A REASON WHEN SUSPENDING
        suspensionReason = await askAdminReason({
            title: "Suspend this account?",
            message: "They are signed out and blocked from signing in until restored.",
            confirmText: "Suspend",
            danger: true,
            quick: ["Scam or fraud", "Harassment", "Spam", "Fake identity"]
        });

        if (suspensionReason === null) {
            return;
        }

    } else if (!confirm("Restore this account?")) {
        return;
    }

    accountActionBtn.disabled = true;

    try {

        const { error } = await supabaseClient.rpc(
            "admin_set_account_status",
            {
                p_user_id: user.user_id,
                p_status: newStatus,
                p_reason: suspensionReason
            }
        );

        if (error) throw error;

        await loadAccountStatus();
        await loadSuspendedAccounts();
        loadAdminExtras();

        alert(`Account ${newStatus} successfully.`);

    } catch (error) {

        console.error(error);
        alert(error.message || "Unable to update account.");

    } finally {

        accountActionBtn.disabled = false;
    }
});







;loadAdminUserRoles(user.user_id);
    
            });

 adminUsersList.appendChild(button);     
        });

    } catch (error) {

        console.error("Admin user search error:", error);
        adminUsersList.textContent =
            error.message || "Unable to search users.";

    } finally {

        if (adminUserSearchBtn) {
            adminUserSearchBtn.disabled = false;
        }
    }
}


adminUserSearchBtn?.addEventListener(
    "click",
    searchAdminUsers
);

adminUserSearch?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();
        searchAdminUsers();
    }
});


// SHOW ADMIN MESSAGES
function showAdminMessage(message, isError = false) {
    if (!adminMessage) {
        if (typeof admToast === "function") admToast(message, isError);
        return;
    }

    adminMessage.textContent = message;
    adminMessage.style.color = isError ? "#dc2626" : "#0b2f5f";

    if (typeof admToast === "function") admToast(message, isError);
}


// CHECK ADMIN ACCESS
async function checkAdminAccess(user) {

    if (!user) return;

    currentAdminUser = user;

    if (adminEntry) {
        adminEntry.classList.add("hidden");
    }

    if (adminDashboard) {
        adminDashboard.classList.add("hidden");
    }

    try {

        const { data, error } = await supabaseClient
            .rpc("is_admin");

        if (error) throw error;

        if (data === true && adminEntry) {
            adminEntry.classList.remove("hidden");

            /* easy-to-find shortcut on the dashboard home */
            const grid = document.querySelector("#dashboard .dashboard-grid");

            if (grid && !document.getElementById("oqAdminCard")) {

                const card = document.createElement("article");
                card.className = "dashboard-card";
                card.id = "oqAdminCard";

                const title = document.createElement("h3");
                title.textContent = "🛡️ Admin Centre";

                const text = document.createElement("p");
                text.textContent = "Reports, approvals and platform control.";

                const open = document.createElement("button");
                open.type = "button";
                open.className = "btn btn-gold";
                open.textContent = "Open Admin Centre";
                open.addEventListener("click", function () {
                    const real = document.getElementById("openAdminDashboard");
                    if (real) real.click();
                });

                card.append(title, text, open);
                grid.insertBefore(card, grid.firstChild);
            }
        }

    } catch (error) {

        console.error("Admin access check failed:", error);

    }
}



// LOAD PENDING ROLE APPLICATIONS
async function loadPendingRoleRequests() {

    if (!pendingRoleRequestsList) return;

    pendingRoleRequestsList.textContent =
        "Loading role applications...";

    try {

        const { data, error } = await supabaseClient
            .rpc("admin_list_pending_role_requests");

        if (error) throw error;

        const requests = data || [];

        if (pendingRoleCount) {
            pendingRoleCount.textContent =
                requests.length + " Pending";
        }

        pendingRoleRequestsList.replaceChildren();

        if (requests.length === 0) {
            pendingRoleRequestsList.textContent =
                "There are no pending role applications.";
            return;
        }

        requests.forEach(request => {

            const card = document.createElement("div");
            card.className = "admin-stat-card";

            const applicant = document.createElement("h3");
            applicant.textContent =
                `${request.first_name || "Unknown"} ${request.last_name || ""}`;

            const role = document.createElement("p");
            role.textContent =
                "Requested role: " + request.role_name.replaceAll("_", " ");

            const approveBtn = document.createElement("button");
            approveBtn.type = "button";
            approveBtn.textContent = "Approve";
            approveBtn.className = "btn btn-primary";

            const rejectBtn = document.createElement("button");
            rejectBtn.type = "button";
            rejectBtn.textContent = "Reject";
            rejectBtn.className = "btn btn-outline";

            approveBtn.addEventListener("click", () => {
                reviewRoleApplication(request, "active");
            });

            rejectBtn.addEventListener("click", () => {
                reviewRoleApplication(request, "rejected");
            });

            card.append(
                applicant,
                role,
                approveBtn,
                rejectBtn
            );

            pendingRoleRequestsList.appendChild(card);

        });

    } catch (error) {

        console.error(
    "Role applications loading error:",
    JSON.stringify(error, null, 2)
);

        pendingRoleRequestsList.textContent =
            "Unable to load role applications.";

    }
}


/* =========================================
   OQAVIRA ADMIN NOTIFICATIONS
========================================= */

(function setupAdminNotifications() {

    const bell = document.getElementById("adminNotificationsBtn");
    const headerActions = document.querySelector(
        "#adminDashboard .admin-topbar-actions"
    );

    if (!bell || !headerActions) return;

    // Create notification count
    const badge = document.createElement("span");
    badge.id = "adminNotificationCount";
    badge.className = "admin-notification-count hidden";
    bell.style.position = "relative";
    bell.appendChild(badge);

    // Create notification panel
    const panel = document.createElement("div");
    panel.id = "adminNotificationPanel";
    panel.className = "admin-notification-panel hidden";
    panel.setAttribute("aria-live", "polite");

    headerActions.appendChild(panel);

    const notificationSources = [
        {
            title: "Service submissions",
            view: "adminServices",
            load: async () => {
                const { count, error } = await supabaseClient
                    .from("services")
                    .select("id", { count: "exact", head: true })
                    .eq("is_verified", false)
                    .eq("is_active", true);

                if (error) throw error;
                return count || 0;
            }
        },
        {
            title: "Job approvals",
            view: "adminJobs",
            load: async () => {
                const { count, error } = await supabaseClient
                    .from("job_listings")
                    .select("id", { count: "exact", head: true })
                    .eq("status", "pending");

                if (error) throw error;
                return count || 0;
            }
        },
        {
            title: "Business approvals",
            view: "adminBusinesses",
            load: async () => {
                const { count, error } = await supabaseClient
                    .from("businesses")
                    .select("id", { count: "exact", head: true })
                    .eq("status", "pending");

                if (error) throw error;
                return count || 0;
            }
        },
        {
            title: "Role applications",
            view: "adminRoles",
            load: async () => {
                const { data, error } = await supabaseClient
                    .rpc("admin_list_pending_role_requests");

                if (error) throw error;
                return (data || []).length;
            }
        },
        {
            title: "Provider verifications",
            view: "adminVerification",
            load: async () => {
                const { data, error } = await supabaseClient
                    .rpc("admin_list_pending_provider_applications");

                if (error) throw error;
                return (data || []).length;
            }
        },
        {
            title: "Open reports",
            view: "adminReports",
            load: async () => {
                const { data, error } = await supabaseClient
                    .rpc("admin_list_reports", { p_status: "open" });

                if (error) throw error;
                return (data || []).length;
            }
        }
    ];

    async function refreshAdminNotifications() {

        panel.textContent = "Checking pending submissions...";

        let total = 0;
        const results = [];

        for (const source of notificationSources) {
            try {
                const count = await source.load();
                total += count;

                results.push({
                    ...source,
                    count,
                    failed: false
                });

            } catch (error) {
                console.error(
                    "Notification error:",
                    source.title,
                    error
                );

                results.push({
                    ...source,
                    count: 0,
                    failed: true
                });
            }
        }

        badge.textContent = total > 99 ? "99+" : String(total);
        badge.classList.toggle("hidden", total === 0);

        panel.replaceChildren();

        const heading = document.createElement("h3");
        heading.textContent = "Admin Notifications";
        panel.appendChild(heading);

        results.forEach(item => {

            const row = document.createElement("button");
            row.type = "button";
            row.className = "admin-notification-item";

            if (item.failed) {
                row.textContent = item.title + " — Unable to check";
                row.disabled = true;
            } else {
                row.textContent =
                    item.title + " — " + item.count + " pending";

                row.addEventListener("click", () => {
                    const link = document.querySelector(
                        '#adminDashboard .admin-nav-link[href="#' +
                        item.view + '"]'
                    );

                    if (link) link.click();

                    panel.classList.add("hidden");
                });
            }

            panel.appendChild(row);
        });

        const refresh = document.createElement("button");
        refresh.type = "button";
        refresh.textContent = "Refresh Notifications";
        refresh.className = "btn btn-gold";

        refresh.addEventListener(
            "click",
            refreshAdminNotifications
        );

        panel.appendChild(refresh);
    }

    bell.addEventListener("click", async () => {

        const isOpening = panel.classList.contains("hidden");

        panel.classList.toggle("hidden");

        if (isOpening) {
            await refreshAdminNotifications();
        }
    });

})();



// ==========================================
// LOAD PENDING PROVIDER VERIFICATION APPLICATIONS
// ==========================================

const pendingProviderApplicationsList =
    document.getElementById("pendingProviderApplicationsList");

const pendingProviderVerificationCount =
    document.getElementById("pendingProviderVerificationCount");

const providerVerificationAdminMessage =
    document.getElementById("providerVerificationAdminMessage");

const refreshProviderApplicationsBtn =
    document.getElementById("refreshProviderApplicationsBtn");


async function loadPendingProviderApplications() {

    if (!pendingProviderApplicationsList) return;

    pendingProviderApplicationsList.textContent =
        "Loading provider applications...";

    try {

        const { data, error } = await supabaseClient
            .rpc("admin_list_pending_provider_applications");

        if (error) throw error;

        const applications = data || [];

        if (pendingProviderVerificationCount) {
            pendingProviderVerificationCount.textContent =
                applications.length + " Pending";
        }

        pendingProviderApplicationsList.replaceChildren();

        if (applications.length === 0) {
            pendingProviderApplicationsList.textContent =
                "There are no pending provider verification applications.";
            return;
        }

        applications.forEach(application => {

            const card = document.createElement("div");
            card.className = "admin-stat-card provider-verification-card";
            const applicant = document.createElement("h3");
            applicant.textContent =
                `${application.first_name || "Unknown"} ${application.last_name || ""}`;

            const category = document.createElement("p");
            category.textContent =
                "Service category: " + application.service_category;

            const experience = document.createElement("p");
            experience.textContent =
                "Experience: " + application.experience_years + " years";

            const area = document.createElement("p");
            area.textContent =
                "Service area: " + application.service_area;

            const skills = document.createElement("p");
            skills.textContent =
                "Skills: " + (application.skills || []).join(", ");

            
            
const bio = document.createElement("p");
bio.textContent =
    "Biography: " + (application.professional_bio || "Not provided");

// VIEW CERTIFICATE
const certificateBtn = document.createElement("button");
certificateBtn.type = "button";
certificateBtn.textContent = "View Certificate";
certificateBtn.className = "btn btn-outline";

certificateBtn.addEventListener("click", async function() {

    const { data, error } = await supabaseClient.storage
        .from("provider-documents")
        .createSignedUrl(application.certificate_path, 300);

    if (error) {
        alert("Unable to open certificate: " + error.message);
        return;
    }

    window.open(data.signedUrl, "_blank");

});

// VIEW IDENTITY DOCUMENT
const identityBtn = document.createElement("button");
identityBtn.type = "button";
identityBtn.textContent = "View Identity Document";
identityBtn.className = "btn btn-outline";

identityBtn.addEventListener("click", async function() {

    const { data, error } = await supabaseClient.storage
        .from("provider-documents")
        .createSignedUrl(application.identity_document_path, 300);

    if (error) {
        alert("Unable to open identity document: " + error.message);
        return;
    }

    window.open(data.signedUrl, "_blank");

});

// APPROVE APPLICATION
const approveBtn = document.createElement("button");
approveBtn.type = "button";
approveBtn.textContent = "Approve Provider";
approveBtn.className = "btn btn-primary";

approveBtn.addEventListener("click", async function() {

    if (!confirm("Are you sure you want to approve this provider?")) {
        return;
    }

    approveBtn.disabled = true;

    try {

        const { error } = await supabaseClient.rpc(
            "admin_review_provider_application",
            {
                p_application_id: application.application_id,
                p_new_status: "approved",
                p_rejection_reason: null
            }
        );

        if (error) throw error;

        alert("Provider application approved successfully.");

        await loadPendingProviderApplications();

    } catch (error) {

        console.error("Provider approval error:", error);
        alert(error.message || "Unable to approve provider.");

        approveBtn.disabled = false;

    }

});

// REJECT APPLICATION
const rejectBtn = document.createElement("button");
rejectBtn.type = "button";
rejectBtn.textContent = "Reject Provider";
rejectBtn.className = "btn btn-outline";

rejectBtn.addEventListener("click", async function() {

    const reason = prompt("Enter the reason for rejecting this application:");

    if (!reason || !reason.trim()) {
        alert("A rejection reason is required.");
        return;
    }

    rejectBtn.disabled = true;

    try {

        const { error } = await supabaseClient.rpc(
            "admin_review_provider_application",
            {
                p_application_id: application.application_id,
                p_new_status: "rejected",
                p_rejection_reason: reason.trim()
            }
        );

        if (error) throw error;

        alert("Provider application rejected.");

        await loadPendingProviderApplications();

    } catch (error) {

        console.error("Provider rejection error:", error);
        alert(error.message || "Unable to reject provider.");

        rejectBtn.disabled = false;

    }

});


const documentActions = document.createElement("div");
documentActions.className = "provider-document-actions";

documentActions.append(
    certificateBtn,
    identityBtn
);

const reviewActions = document.createElement("div");
reviewActions.className = "provider-review-actions";

reviewActions.append(
    approveBtn,
    rejectBtn
);

card.append(
    applicant,
    category,
    experience,
    area,
    skills,
    bio,
    documentActions,
    reviewActions
    
    
);

pendingProviderApplicationsList.appendChild(card);

}); // End applications.forEach

    } catch (error) {

        const errorDetails =
            error.message ||
            error.details ||
            error.hint ||
            JSON.stringify(error);

        pendingProviderApplicationsList.textContent =
            "Unable to load provider applications.";

        if (providerVerificationAdminMessage) {
            providerVerificationAdminMessage.textContent =
                errorDetails;
        }

    }

} // End loadPendingProviderApplications

    
    
    
    
        

// REFRESH PROVIDER APPLICATIONS

refreshProviderApplicationsBtn?.addEventListener(
    "click",
    loadPendingProviderApplications
);


// REVIEW ROLE APPLICATION
async function reviewRoleApplication(request, newStatus) {

    const action = newStatus === "active" ? "approve" : "reject";

    if (!confirm(`Are you sure you want to ${action} this application?`)) {
        return;
    }

    try {

        const { error } = await supabaseClient.rpc(
            "admin_review_role",
            {
                p_user_id: request.user_id,
                p_role_name: request.role_name,
                p_new_status: newStatus
            }
        );

        if (error && /cannot (approve|review|reject) your own/i.test(String(error.message || ""))) {

            /* the platform owner may approve their own role; it is logged */
            const mine = await supabaseClient.auth.getUser();
            const myId = mine && mine.data && mine.data.user && mine.data.user.id;

            if (myId && myId === request.user_id) {

                if (!confirm("This is your own application. As the super admin you may approve it. The action is saved in the audit log. Continue?")) {
                    return;
                }

                const own = await supabaseClient.rpc("admin_approve_own_role", {
                    p_role_name: request.role_name,
                    p_new_status: newStatus === "active" ? "active" : "rejected"
                });

                if (own.error) {
                    throw new Error(/function|schema cache|does not exist/i.test(String(own.error.message))
                        ? "Run oqavira-self-role.sql in Supabase first."
                        : own.error.message);
                }

                if (own.data !== "ok") throw new Error("This application was not found or is already decided.");

                showAdminMessage("Your own role was " + (newStatus === "active" ? "approved" : "rejected") + ".");
                await loadPendingRoleRequests();
                return;
            }
        }

        if (error) throw error;

        showAdminMessage(
            "Role application " + action + "d successfully."
        );

        await loadPendingRoleRequests();

    } catch (error) {

        console.error(
    "Role review error:",
    JSON.stringify(error, null, 2)
);
        showAdminMessage(
            "Unable to review this application: " + error.message,
            true
        );

    }
}


// LOAD PENDING JOBS
async function loadPendingJobs() {

    const list = getElement("pendingJobsList");
    const count = getElement("pendingJobCount");

    if (!list) return;

    list.textContent = "Loading pending jobs...";

    const { data, error } = await supabaseClient
        .from("job_listings")
        .select("id, title, description, category, job_type, workplace_type, location, created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Pending jobs error:", error);
        list.textContent = "Unable to load pending jobs.";
        return;
    }

    count.textContent = `${data.length} Pending`;
    list.replaceChildren();

    if (!data.length) {
        list.textContent = "No pending job submissions.";
        return;
    }

    data.forEach(job => {

        const card = document.createElement("div");
        card.className = "pending-service-card";

        const title = document.createElement("h3");
        title.textContent = job.title;

        const description = document.createElement("p");
        description.textContent = job.description;

        const details = document.createElement("p");
        details.textContent =
            `${job.category || "General"} • ${job.job_type || "Job"} • ${job.location || "Location not specified"}`;

        const approve = document.createElement("button");
        approve.type = "button";
        approve.className = "btn btn-gold";
        approve.textContent = "Approve";

        const reject = document.createElement("button");
        reject.type = "button";
        reject.className = "btn btn-outline";
        reject.textContent = "Reject";

        approve.addEventListener("click", () =>
            updateJobStatus(job.id, "approved")
        );

        reject.addEventListener("click", async () => {
            const why = await askRejectionReason();
            if (why === null) return;
            await updateJobStatus(job.id, "rejected");
            await saveRejectionReason("job", job.id, why);
        });

        card.append(
            title,
            description,
            details,
            approve,
            reject
        );

        list.appendChild(card);
    });
}


// APPROVE OR REJECT JOB
async function updateJobStatus(jobId, status) {

    showAdminMessage("Updating job status...");

    const { data, error } = await supabaseClient
        .from("job_listings")
        .update({ status })
        .eq("id", jobId)
        .eq("status", "pending")
        .select("id");

    if (error) {
        console.error("Job approval error:", error);
        showAdminMessage(error.message, true);
        return;
    }

    if (!data || !data.length) {
        showAdminMessage(
            "Job was not updated. Check your admin permissions.",
            true
        );
        return;
    }

    showAdminMessage(
        status === "approved"
            ? "Job approved successfully."
            : "Job rejected successfully."
    );

    await loadPendingJobs();
}


// OPEN ADMIN DASHBOARD
openAdminDashboard?.addEventListener("click", async function() {

    if (!currentAdminUser) {
        showAdminMessage("Please log in again.", true);
        return;
    }

    if (dashboardGrid) {
        dashboardGrid.classList.add("hidden");
    }

    if (dashboardWelcome) {
        dashboardWelcome.classList.add("hidden");
    }

    if (servicesMarketplace) {
        servicesMarketplace.classList.add("hidden");
    }

    if (adminDashboard) {
        adminDashboard.classList.remove("hidden");
    }

    await loadPendingServices();
    await loadTotalUsers();
    await loadPendingRoleRequests();
    await loadPendingProviderApplications();
await loadPendingJobs();
    await loadPendingBusinesses();
    await loadSuspendedAccounts();
    await loadAdminExtras();
});




/* =========================================
   OQAVIRA SERVICE PROVIDER DASHBOARD
========================================= */

// OPEN SERVICE PROVIDER DASHBOARD

 async function openProviderDashboard() {

    const providerDashboard =
        document.getElementById("providerDashboard");

    if (!providerDashboard) {
        console.error("Provider dashboard not found.");
        return;
    }

    // HIDE MAIN DASHBOARD
    dashboardGrid?.classList.add("hidden");
    dashboardWelcome?.classList.add("hidden");

    // HIDE SERVICES MARKETPLACE
    servicesMarketplace?.classList.add("hidden");

    // HIDE ADMIN DASHBOARD
    adminDashboard?.classList.add("hidden");

    // SHOW PROVIDER DASHBOARD
    providerDashboard.classList.remove("hidden");

    // LOAD PROVIDER BOOKINGS
    await loadProviderBookings();
}


// PROVIDER DASHBOARD BACK BUTTON
const providerBackToDashboard =
    document.getElementById("providerBackToDashboard");

providerBackToDashboard?.addEventListener("click", function() {

    document.getElementById("providerDashboard")
        ?.classList.add("hidden");

    document.getElementById("providerVerificationSection")
        ?.classList.add("hidden");

    dashboardGrid?.classList.remove("hidden");
    dashboardWelcome?.classList.remove("hidden");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});
 

// ACCEPT OR DECLINE A BOOKING
async function updateProviderBookingStatus(bookingId, newStatus, button) {

    const confirmed = confirm(
        newStatus === "accepted" ? "Accept this booking request?"
        : newStatus === "completed" ? "Mark this job as completed? The customer can then review you."
        : newStatus === "in_progress" ? "Mark this job as started?"
        : "Decline this booking request?"
    );

    if (!confirmed) return;

    button.disabled = true;

    try {

        const { data: { user }, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !user) {
            throw new Error("Please log in again.");
        }

        /* preferred: database function (oqavira-manage.sql) */
        const viaDb = await supabaseClient.rpc("provider_set_booking_status", {
            p_id: bookingId, p_status: newStatus
        });

        if (!viaDb.error) {
            if (viaDb.data === "missing") throw new Error("This booking was not found.");
            if (viaDb.data === "not_allowed") throw new Error("This booking can no longer be changed.");
        } else if (/function|schema cache|does not exist/i.test(String(viaDb.error.message))) {

            const { data, error } = await supabaseClient
                .from("service_bookings")
                .update({ status: newStatus })
                .eq("id", bookingId)
                .eq("provider_id", user.id)
                .eq("status", "pending")
                .select("id");

            if (error) throw error;

            if (!data || data.length === 0) {
                throw new Error("Booking could not be updated. Ask OQAVIRA support to switch on booking updates (oqavira-manage.sql).");
            }
        } else {
            throw viaDb.error;
        }

        alert("Booking updated successfully!");

        await loadProviderBookings();

    } catch (error) {

        console.error("Booking update error:", error);
        alert(error.message);

        button.disabled = false;
    }
}





// SECURE PROVIDER DASHBOARD ACCESS
const openProviderDashboardBtn =
    document.getElementById("openProviderDashboardBtn");

openProviderDashboardBtn?.addEventListener("click", async function() {

    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) {
        alert("Please log in first.");
        return;
    }

    try {

        const roles = await loadUserRoles(user);

     if (!roles.includes("service_provider")) {
    alert("Access denied. Service Provider role required.");
    return;
}

const { data: providerRole, error: roleError } =
    await supabaseClient
        .from("user_roles")
        .select("status, roles!inner(name)")
        .eq("user_id", user.id)
        .eq("roles.name", "service_provider")
        .maybeSingle();

if (roleError) throw roleError;

if (!providerRole || providerRole.status !== "active") {
    alert("Your Service Provider account is awaiting approval.");
    return;
}   

        await openProviderDashboard();

    } catch (error) {

        console.error("Provider access error:", error);

        alert("Unable to verify your account permissions.");
    }
});



// PROVIDER VERIFICATION FORM NAVIGATION

const openProviderVerificationBtn =
    document.getElementById("openProviderVerificationBtn");

const closeProviderVerificationBtn =
    document.getElementById("closeProviderVerificationBtn");

const providerVerificationSection =
    document.getElementById("providerVerificationSection");

const providerDashboardSection =
    document.getElementById("providerDashboard");

// OPEN VERIFICATION FORM
openProviderVerificationBtn?.addEventListener("click", function() {

    providerDashboardSection?.classList.add("hidden");
    providerVerificationSection?.classList.remove("hidden");

    providerVerificationSection?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

});

// RETURN TO PROVIDER DASHBOARD
closeProviderVerificationBtn?.addEventListener("click", function() {

    providerVerificationSection?.classList.add("hidden");
    providerDashboardSection?.classList.remove("hidden");

    providerDashboardSection?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

});






// SUBMIT PROVIDER VERIFICATION APPLICATION

const providerVerificationForm =
    document.getElementById("providerVerificationForm");

const providerVerificationMessage =
    document.getElementById("providerVerificationMessage");

providerVerificationForm?.addEventListener("submit", async function(event) {

    event.preventDefault();

    const submitButton = providerVerificationForm.querySelector(
        'button[type="submit"]'
    );

    const category =
        document.getElementById("verificationCategory").value;

    const skills =
        document.getElementById("verificationSkills").value
            .split(",")
            .map(skill => skill.trim())
            .filter(Boolean);

    const experience =
        Number(document.getElementById("verificationExperience").value);

    const serviceArea =
        document.getElementById("verificationArea").value.trim();

    const bio =
        document.getElementById("verificationBio").value.trim();

    const certificate =
        document.getElementById("verificationCertificate").files[0];

    const identity =
        document.getElementById("verificationIdentity").files[0];

    const allowedTypes = [
        "application/pdf",
        "image/jpeg",
        "image/png"
    ];

    const maxSize = 5 * 1024 * 1024;

    if (!certificate || !identity) {
        providerVerificationMessage.textContent =
            "Please select both required documents.";
        return;
    }

    for (const file of [certificate, identity]) {

        if (!allowedTypes.includes(file.type)) {
            providerVerificationMessage.textContent =
                "Only PDF, JPEG and PNG files are allowed.";
            return;
        }

        if (file.size > maxSize) {
            providerVerificationMessage.textContent =
                "Each document must be 5 MB or smaller.";
            return;
        }
    }

    if (skills.length === 0) {
        providerVerificationMessage.textContent =
            "Please enter at least one skill, separated by commas.";
        return;
    }

    try {

        submitButton.disabled = true;
        providerVerificationMessage.textContent =
            "Submitting your application...";

        const { data: { user }, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !user) {
            throw new Error("Please log in before submitting.");
        }

        // CHECK FOR AN EXISTING APPLICATION
        const { data: existingApplication, error: checkError } =
            await supabaseClient
                .from("provider_applications")
                .select("id, status")
                .eq("user_id", user.id)
                .maybeSingle();

        if (checkError) throw checkError;

        if (existingApplication) {
            throw new Error(
                "You already have a verification application. Current status: " +
                existingApplication.status
            );
        }

        // CREATE PRIVATE STORAGE FILE PATHS
        const certificatePath =
            user.id + "/" + Date.now() + "-certificate-" + certificate.name;

        const identityPath =
            user.id + "/" + Date.now() + "-identity-" + identity.name;

        // UPLOAD CERTIFICATE
        const { error: certificateError } =
            await supabaseClient.storage
                .from("provider-documents")
                .upload(certificatePath, certificate, {
                    contentType: certificate.type,
                    upsert: false
                });

        if (certificateError) throw certificateError;

        // UPLOAD IDENTITY DOCUMENT
        const { error: identityError } =
            await supabaseClient.storage
                .from("provider-documents")
                .upload(identityPath, identity, {
                    contentType: identity.type,
                    upsert: false
                });

        if (identityError) throw identityError;

        // SAVE APPLICATION DETAILS
        const { error: applicationError } =
            await supabaseClient
                .from("provider_applications")
                .insert({
                    user_id: user.id,
                    service_category: category,
                    skills: skills,
                    experience_years: experience,
                    service_area: serviceArea,
                    professional_bio: bio,
                    certificate_path: certificatePath,
                    identity_document_path: identityPath,
                    status: "pending"
                });

        if (applicationError) throw applicationError;

        providerVerificationMessage.textContent =
            "Application submitted successfully! Awaiting admin review.";

        providerVerificationMessage.style.color = "green";

        providerVerificationForm.reset();

    } catch (error) {

        console.error("Provider verification error:", error);

        providerVerificationMessage.textContent =
            error.message || "Unable to submit your application.";

        providerVerificationMessage.style.color = "red";

    } finally {

        submitButton.disabled = false;

    }

});








// RETURN TO NORMAL DASHBOARD
adminBackBtn?.addEventListener("click", function() {

    adminDashboard?.classList.add("hidden");

    dashboardGrid?.classList.remove("hidden");

    dashboardWelcome?.classList.remove("hidden");

});


// LOAD SERVICES WAITING FOR APPROVAL
async function loadPendingServices() {

    if (!pendingServicesList) return;

    pendingServicesList.replaceChildren();

    showAdminMessage("Loading pending services...");

    const { data, error } = await supabaseClient
        .from("services")
        .select("id, provider_id, title, description, category, price, city, state, created_at")
        .eq("is_verified", false)
        .eq("is_active", true)
        .order("created_at", { ascending: false });

    if (error) {

        console.error("Pending services error:", error);

        showAdminMessage(
            "Unable to load pending services: " + error.message,
            true
        );

        return;
    }

    pendingServiceCount.textContent = (data || []).length;

    if (!data || data.length === 0) {

        showAdminMessage("There are currently no services awaiting approval.");

        const emptyMessage = document.createElement("p");
        emptyMessage.textContent = "No pending services found.";

        pendingServicesList.appendChild(emptyMessage);

        return;
    }

    showAdminMessage("Review the submitted services below.");

    data.forEach(service => {

        const card = document.createElement("div");
        card.className = "pending-service-card";

        const title = document.createElement("h3");
        title.textContent = service.title || "Untitled service";

        const description = document.createElement("p");
        description.textContent = service.description || "No description provided.";

        const category = document.createElement("p");
        category.textContent = "Category: " + (service.category || "Not specified");

        const location = document.createElement("p");
        location.textContent =
            "Location: " + (service.city || "") + ", " + (service.state || "");

        const price = document.createElement("p");
        price.textContent =
            "Price: " +
            (service.price === null ? "Not specified" : "₦" + service.price);

        const approveButton = document.createElement("button");
        approveButton.type = "button";
        approveButton.className = "btn btn-gold";
        approveButton.textContent = "Approve";

        const rejectButton = document.createElement("button");
        rejectButton.type = "button";
        rejectButton.className = "btn btn-outline";
        rejectButton.textContent = "Reject";

        approveButton.addEventListener("click", async function() {
            await updateServiceApproval(service.id, true, approveButton, rejectButton);
        });

        rejectButton.addEventListener("click", async function() {

            const why = await askRejectionReason();
            if (why === null) return;

            const done = await updateServiceApproval(service.id, false, approveButton, rejectButton);
            if (done) await saveRejectionReason("service", service.id, why);
        });

        card.append(
            title,
            description,
            category,
            location,
            price,
            approveButton,
            rejectButton
        );

        pendingServicesList.appendChild(card);

    });

}


// APPROVE OR REJECT A SERVICE
async function updateServiceApproval(serviceId, approved, approveButton, rejectButton) {

    approveButton.disabled = true;
    rejectButton.disabled = true;

    showAdminMessage(
        approved ? "Approving service..." : "Rejecting service..."
    );

    try {

        const updateValues = approved
            ? { is_verified: true }
            : { is_active: false };

        const { data, error } = await supabaseClient
            .from("services")
            .update(updateValues)
            .eq("id", serviceId)
            .select("id");

        if (error) throw error;

        if (!data || data.length === 0) {
            throw new Error("No service was updated. Please check your admin permissions.");
        }

        showAdminMessage(
            approved
                ? "Service approved successfully."
                : "Service rejected successfully."
        );

        await loadPendingServices();
        return true;

    } catch (error) {

        console.error("Service approval error:", error);

        showAdminMessage(
            error.message || "Unable to update this service.",
            true
        );

        approveButton.disabled = false;
        rejectButton.disabled = false;
        return false;

    }

}


// CHECK ADMIN ACCESS WHEN DASHBOARD OPENS
const originalShowDashboard = showDashboard;

showDashboard = async function(user) {

    await originalShowDashboard(user);

    await checkAdminAccess(user);

};






/* =====================================================
   22. START APPLICATION
===================================================== */

initializeOqavira();

console.log(
    "OQAVIRA application initialized successfully."
);

// LOAD SERVICE PROVIDER BOOKINGS
async function loadProviderBookings() {

    const bookingsList =
        document.getElementById("providerBookingsList");

    bookingsList.textContent = "Loading booking requests...";

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) {
        bookingsList.textContent =
            "Please log in to view your booking requests.";
        return;
    }

    const { data, error } = await supabaseClient
        .from("service_bookings")
        .select(`
            id,
            service_id,
            customer_id,
            requested_date,
            location,
            customer_message,
            status,
            created_at,
            services (title)
        `)
        .eq("provider_id", user.id)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Provider bookings error:", error);

        bookingsList.textContent =
            "Unable to load booking requests.";

        return;
    }

    const bookings = data || [];

    // UPDATE DASHBOARD STATISTICS
    document.getElementById("providerPendingCount").textContent =
        bookings.filter(b => b.status === "pending").length;

    document.getElementById("providerAcceptedCount").textContent =
        bookings.filter(b => b.status === "accepted").length;

    document.getElementById("providerProgressCount").textContent =
        bookings.filter(b => b.status === "in_progress").length;

    document.getElementById("providerCompletedCount").textContent =
        bookings.filter(b => b.status === "completed").length;

    // DISPLAY BOOKINGS
    bookingsList.replaceChildren();

    if (bookings.length === 0) {
        bookingsList.textContent =
            "You have no booking requests yet.";
        return;
    }

    bookings.forEach(booking => {

        const card = document.createElement("div");
        
        card.className = "provider-booking-card";
        const service = document.createElement("h4");
        service.textContent =
            booking.services?.title || "Service request";

        const status = document.createElement("p");
        status.textContent =
            "Status: " + booking.status;

        const location = document.createElement("p");
        location.textContent =
            "Customer location: " + booking.location;

        const date = document.createElement("p");
        date.textContent =
            "Preferred date: " +
            (booking.requested_date || "Not specified");

        const message = document.createElement("p");
        message.textContent =
            "Message: " +
            (booking.customer_message || "No additional message");

        card.append(
            service,
            status,
            location,
            date,
            message
        );
       
       // BOOKING ACTION BUTTONS
if (booking.status === "pending") {

    const acceptButton = document.createElement("button");
    acceptButton.textContent = "Accept Request";
    acceptButton.style.backgroundColor = "#000000";
    acceptButton.style.color = "#ffffff";
    acceptButton.style.border = "none";
    acceptButton.style.padding = "12px 18px";
    acceptButton.style.borderRadius = "8px";
    acceptButton.style.cursor = "pointer";
    acceptButton.type = "button";

    acceptButton.addEventListener("click", function() {
        updateProviderBookingStatus(
            booking.id,
            "accepted",
            acceptButton
        );
    });

    const declineButton = document.createElement("button");
    declineButton.textContent = "Decline";
    declineButton.style.backgroundColor = "#dc2626";
    declineButton.style.color = "#ffffff";
    declineButton.style.border = "none";
    declineButton.style.padding = "12px 18px";
    declineButton.style.borderRadius = "8px";
    declineButton.style.cursor = "pointer";
    declineButton.type = "button";

    declineButton.addEventListener("click", function() {
        updateProviderBookingStatus(
            booking.id,
            "cancelled",
            declineButton
        );
    });

    card.append(acceptButton, declineButton);
}
else if (booking.status === "accepted" || booking.status === "in_progress") {

    const doneButton = document.createElement("button");
    doneButton.textContent = "Mark as completed";
    doneButton.className = "btn btn-gold";
    doneButton.type = "button";
    doneButton.addEventListener("click", function() {
        updateProviderBookingStatus(booking.id, "completed", doneButton);
    });
    card.appendChild(doneButton);
}

if (booking.status === "cancelled" || booking.status === "completed") {

    const removeButton = document.createElement("button");
    removeButton.textContent = "🗑 Remove from my list";
    removeButton.className = "btn btn-outline oq-remove-btn";
    removeButton.type = "button";
    removeButton.addEventListener("click", function() {
        if (window.OqManage) window.OqManage.removeBooking(booking.id, removeButton);
    });
    card.appendChild(removeButton);
}

bookingsList.appendChild(card);
    });

}

/* =====================================
   OQAVIRA ENCRYPTION FOUNDATION
   STEP 1: CRYPTO SUPPORT CHECK
===================================== */

async function oqaviraCheckCryptoSupport() {
    try {
        if (!window.crypto || !window.crypto.subtle) {
            throw new Error("Web Crypto API is unavailable.");
        }

        const testKey = await window.crypto.subtle.generateKey(
            {
                name: "AES-GCM",
                length: 256
            },
            false,
            ["encrypt", "decrypt"]
   
);

        console.log(
    "OQAVIRA encryption support:",
    JSON.stringify({
        aesGcm: !!testKey,
        secureContext: window.isSecureContext,
        randomGenerator: !!window.crypto.getRandomValues
    }, null, 2)
);
        

    } catch (error) {
        console.error("OQAVIRA crypto check failed:", error);
    }
}

oqaviraCheckCryptoSupport();


/* =====================================
   OQAVIRA RECOVERY PHRASE GENERATOR
   BIP-39 | 24 WORDS
===================================== */

window.generateOqaviraRecoveryPhrase = function () {
    try {
        const bip39 = window.oqaviraBip39;

        if (!bip39 || !bip39.generateMnemonic || !bip39.wordlist) {
            throw new Error("BIP-39 library is not ready.");
        }

        const phrase = bip39.generateMnemonic(
            bip39.wordlist,
            256
        );
        
        
        
        
   


     

   


        const words = phrase.trim().split(/\s+/);

        if (words.length !== 24) {
            throw new Error("Recovery phrase must contain 24 words.");
        }

        return phrase;

    } catch (error) {
        console.error(
            "OQAVIRA recovery phrase error:",
            error.message
        );

        throw error;
    }
};

console.log("OQAVIRA recovery phrase generator ready.");
window.deriveOqaviraRecoveryKey = async function (phrase) {

    if (!phrase || phrase.trim().split(/\s+/).length !== 24) {
        throw new Error("A valid 24-word recovery phrase is required.");
    }

    const bip39 = window.oqaviraBip39;

    if (!bip39 || !bip39.mnemonicToSeed) {
        throw new Error("BIP-39 library is not ready.");
    }

    const seed = await bip39.mnemonicToSeed(phrase.trim());

    const baseKey = await crypto.subtle.importKey(
        "raw",
        seed,
        "HKDF",
        false,
        ["deriveKey"]
    );

    return await crypto.subtle.deriveKey(
        {
            name: "HKDF",
            hash: "SHA-256",
            salt: new TextEncoder().encode("OQAVIRA-RECOVERY-V1"),
            info: new TextEncoder().encode("MESSAGE-KEY-BACKUP")
        },
        baseKey,
        {
            name: "AES-GCM",
            length: 256
        },
        false,
        ["encrypt", "decrypt"]
    );
};

/* =====================================
   OQAVIRA RECOVERY BACKUP KEY
   VERSION 1
===================================== */

window.oqaviraDeriveBackupKey = async function (
    phrase,
    salt
) {
    if (
        !phrase ||
        phrase.trim().split(/\s+/).length !== 24
    ) {
        throw new Error("A valid 24-word recovery phrase is required.");
    }

    if (!(salt instanceof Uint8Array) || salt.length !== 16) {
        throw new Error("A valid 16-byte backup salt is required.");
    }

    const bip39 = window.oqaviraBip39;

    if (!bip39 || !bip39.mnemonicToSeed) {
        throw new Error("BIP-39 library is not ready.");
    }

    const seed = await bip39.mnemonicToSeed(
        phrase.trim().normalize("NFKD")
    );

    const baseKey = await crypto.subtle.importKey(
        "raw",
        seed,
        "HKDF",
        false,
        ["deriveKey"]
    );

    return crypto.subtle.deriveKey(
        {
            name: "HKDF",
            hash: "SHA-256",
            salt: salt,
            info: new TextEncoder().encode(
                "OQAVIRA-RECOVERY-BACKUP-V1"
            )
        },
        baseKey,
        {
            name: "AES-GCM",
            length: 256
        },
        false,
        ["encrypt", "decrypt"]
    );
};

console.log("OQAVIRA recovery backup key ready.");
window.testOqaviraBackupKey = async function () {
    try {
        const phrase =
            window.generateOqaviraRecoveryPhrase();

        const salt =
            crypto.getRandomValues(new Uint8Array(16));

        const key1 =
            await window.oqaviraDeriveBackupKey(
                phrase,
                salt
            );

        const iv =
            crypto.getRandomValues(new Uint8Array(12));

        const message =
            new TextEncoder().encode(
                "OQAVIRA BACKUP TEST"
            );

        const encrypted =
            await crypto.subtle.encrypt(
                { name: "AES-GCM", iv },
                key1,
                message
            );

        const key2 =
            await window.oqaviraDeriveBackupKey(
                phrase,
                salt
            );

        const decrypted =
            await crypto.subtle.decrypt(
                { name: "AES-GCM", iv },
                key2,
                encrypted
            );

        const result =
            new TextDecoder().decode(decrypted);

        if (result !== "OQAVIRA BACKUP TEST") {
            throw new Error("Backup test failed.");
        }

        console.log(
            "OQAVIRA BACKUP KEY TEST PASSED"
        );

        return true;

    } catch (error) {
        console.error(
            "OQAVIRA backup test failed:",
            error
        );

        return false;
    }
};
/* =====================================
   OQAVIRA LOCAL KEY MANAGER
   DEVICE IDENTITY | VERSION 1
===================================== */

window.oqaviraGetOrCreateDeviceIdentity = async function () {
    try {
        const { data: { user }, error } =
            await supabaseClient.auth.getUser();

        if (error) throw error;

        if (!user) {
            throw new Error("Please log in first.");
        }

        // Open local key database
        const db = await new Promise((resolve, reject) => {
            const request = indexedDB.open(
                "OQAVIRA_SECURE_KEYS",
                1
            );

            request.onupgradeneeded = () => {
                const database = request.result;

                if (!database.objectStoreNames.contains("identities")) {
                    database.createObjectStore("identities");
                }
            };

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        // Check whether this user already has a device identity
        const existing = await new Promise((resolve, reject) => {
            const transaction = db.transaction(
                "identities",
                "readonly"
            );

            const request = transaction
                .objectStore("identities")
                .get(user.id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        if (existing) {
            db.close();
            console.log("Existing OQAVIRA device identity loaded.");
            return existing;
        }

        // Generate a new ECDH identity
        const keyPair = await crypto.subtle.generateKey(
            {
                name: "ECDH",
                namedCurve: "P-256"
            },
            false,
            ["deriveKey"]
        );

        // Export only the public key
        const publicKey = await crypto.subtle.exportKey(
            "jwk",
            keyPair.publicKey
        );

        const identity = {
            userId: user.id,
            privateKey: keyPair.privateKey,
            publicKey: publicKey,
            createdAt: new Date().toISOString()
        };

        // Save identity locally
        await new Promise((resolve, reject) => {
            const transaction = db.transaction(
                "identities",
                "readwrite"
            );

            transaction.objectStore("identities").put(
                identity,
                user.id
            );

            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
        });

        db.close();

        console.log("New OQAVIRA device identity created.");
        return identity;

    } catch (error) {
        console.error("OQAVIRA key manager error:", error);
        throw error;
    }
};

console.log("OQAVIRA local key manager ready.");


function oqaviraCanonicalJSON(value) {
    if (Array.isArray(value)) {
        return "[" + value.map(oqaviraCanonicalJSON).join(",") + "]";
    }

    if (value && typeof value === "object") {
        const keys = Object.keys(value).sort();

        return "{" + keys.map(key =>
            JSON.stringify(key) + ":" +
            oqaviraCanonicalJSON(value[key])
        ).join(",") + "}";
    }

    return JSON.stringify(value);
}
/* =====================================
   OQAVIRA DEVICE SIGNING IDENTITY
   ECDSA P-256 | VERSION 1
===================================== */

window.oqaviraEnsureSigningIdentity = async function () {
    let db;

    try {
        // Load the existing ECDH identity
        const identity =
            await window.oqaviraGetOrCreateDeviceIdentity();

        db = await new Promise((resolve, reject) => {
            const request = indexedDB.open(
                "OQAVIRA_SECURE_KEYS",
                1
            );

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        // Add a stable device ID to older identity records
        if (!identity.deviceId) {
            identity.deviceId = crypto.randomUUID();
        }

        // Generate a signing identity if one doesn't exist
        if (
            !identity.signingPrivateKey ||
            !identity.signingPublicKey
        ) {
            const signingPair = await crypto.subtle.generateKey(
                {
                    name: "ECDSA",
                    namedCurve: "P-256"
                },
                false,
                ["sign", "verify"]
            );

            const signingPublicKey =
                await crypto.subtle.exportKey(
                    "jwk",
                    signingPair.publicKey
                );

            // Bind the signing identity to the device's ECDH key
    
            
const signedData = oqaviraCanonicalJSON({
    userId: identity.userId,
    deviceId: identity.deviceId,
    ecdhPublicKey: identity.publicKey
});

            const signature = await crypto.subtle.sign(
                {
                    name: "ECDSA",
                    hash: "SHA-256"
                },
                signingPair.privateKey,
                new TextEncoder().encode(signedData)
            );

            identity.signingPrivateKey =
                signingPair.privateKey;

            identity.signingPublicKey =
                signingPublicKey;

            identity.identitySignature =
                oqaviraToBase64(signature);

            identity.signingVersion = 1;
        }


// Re-sign using canonical JSON for database compatibility
const canonicalSignedData = oqaviraCanonicalJSON({
    userId: identity.userId,
    deviceId: identity.deviceId,
    ecdhPublicKey: identity.publicKey
});

const newSignature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    identity.signingPrivateKey,
    new TextEncoder().encode(canonicalSignedData)
);

identity.identitySignature = oqaviraToBase64(newSignature);
        // Verify the signature before saving
        const importedPublicKey =
            await crypto.subtle.importKey(
                "jwk",
                identity.signingPublicKey,
                {
                    name: "ECDSA",
                    namedCurve: "P-256"
                },
                true,
               ["verify"]
            );
            
            
        const signedData = oqaviraCanonicalJSON({
    userId: identity.userId,
    deviceId: identity.deviceId,
    ecdhPublicKey: identity.publicKey
});

        const signatureBytes = oqaviraFromBase64(
            identity.identitySignature
        );

        const valid = await crypto.subtle.verify(
            {
                name: "ECDSA",
                hash: "SHA-256"
            },
            importedPublicKey,
            signatureBytes,
            new TextEncoder().encode(signedData)
        );

        if (!valid) {
            throw new Error(
                "Device identity signature verification failed."
            );
        }

        // Save the updated identity without replacing ECDH keys
        await new Promise((resolve, reject) => {
            const transaction = db.transaction(
                "identities",
                "readwrite"
            );

            transaction.objectStore("identities").put(
                identity,
                identity.userId
            );

            transaction.oncomplete = resolve;
            transaction.onerror = () =>
                reject(transaction.error);
            transaction.onabort = () =>
                reject(transaction.error);
        });

        console.log(
            "OQAVIRA signing identity ready and verified."
        );



        identity.verified = true;

return identity;
        
        

    } catch (error) {
        console.error(
            "OQAVIRA signing identity error:",
            error
        );
        throw error;

    } finally {
        if (db) db.close();
    }
};

console.log("OQAVIRA ECDSA signing system ready.");

/* =====================================
   REGISTER OQAVIRA DEVICE IN SUPABASE
===================================== */

window.oqaviraRegisterDevice = async function () {
    try {
        // Confirm the user is logged in
        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
            throw new Error("Please log in first.");
        }


        // Load and verify local device identity
        const identity =
            await window.oqaviraGetOrCreateDeviceIdentity();

        const signing =
            await window.oqaviraEnsureSigningIdentity();

        if (!signing.verified) {
            throw new Error("Device signature verification failed.");
        }

        if (identity.userId !== user.id) {
            throw new Error("Device identity does not match this account.");
        }

        // Create fingerprint from public keys only
        const publicBundle = JSON.stringify({
            userId: user.id,
            deviceId: identity.deviceId,
            ecdhPublicKey: identity.publicKey,
            signingPublicKey: signing.signingPublicKey
        });

        const hash = await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(publicBundle)
        );

        const fingerprint = Array.from(new Uint8Array(hash))
            .map(byte => byte.toString(16).padStart(2, "0"))
            .join("");

        // Upload public keys only
        const { data, error } = await supabaseClient
            .from("user_device_keys")
            .upsert({
                user_id: user.id,
                device_id: identity.deviceId,
                ecdh_public_key: identity.publicKey,
                signing_public_key: signing.signingPublicKey,
                identity_signature: signing.identitySignature,
                key_fingerprint: fingerprint,
                key_version: 1
            }, {
                onConflict: "user_id,device_id"
            })
            .select()
            .single();

        if (error) throw error;

        console.log("OQAVIRA device registered successfully.");
        console.log("Device ID:", data.device_id);
        console.log("Fingerprint:", data.key_fingerprint);

        return data;

    } catch (error) {
        console.error("OQAVIRA device registration failed:", error);
        throw error;
    }
};


/* =====================================
   OQAVIRA MESSAGE ENCRYPTION
   AES-256-GCM | VERSION 1
===================================== */

function oqaviraToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = "";

    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }

    return btoa(binary);
}

function oqaviraFromBase64(value) {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }

    return bytes;
}

// ENCRYPT MESSAGE
window.oqaviraEncryptMessage = async function (
    plainText,
    conversationKey
) {
    if (!plainText || !plainText.trim()) {
        throw new Error("Message cannot be empty.");
    }

    if (!conversationKey) {
        throw new Error("Conversation encryption key is missing.");
    }

    const iv = crypto.getRandomValues(
        new Uint8Array(12)
    );

    const encodedMessage = new TextEncoder().encode(
        plainText
    );

    const encrypted = await crypto.subtle.encrypt(
        {
            name: "AES-GCM",
            iv: iv
        },
        conversationKey,
        encodedMessage
    );

    return {
        ciphertext: JSON.stringify({
            iv: oqaviraToBase64(iv),
            data: oqaviraToBase64(encrypted)
        }),
        encryption_version: 1
    };
};

// DECRYPT MESSAGE
window.oqaviraDecryptMessage = async function (
    encryptedMessage,
    conversationKey
) {
    if (!encryptedMessage || !conversationKey) {
        throw new Error("Encrypted message or key is missing.");
    }

    const packageData = JSON.parse(encryptedMessage);

    const iv = oqaviraFromBase64(packageData.iv);
    const encryptedData = oqaviraFromBase64(packageData.data);

    const decrypted = await crypto.subtle.decrypt(
        {
            name: "AES-GCM",
            iv: iv
        },
        conversationKey,
        encryptedData
    );

    return new TextDecoder().decode(decrypted);
};

console.log("OQAVIRA message encryption functions ready.");










// =====================================
// OQAVIRA SECURE ATTACHMENT UPLOAD
// =====================================

window.oqaviraEncryptAndUploadAttachment = async function (
    file,
    conversationId,
    conversationKey
) {
    if (!file || !conversationId || !conversationKey) {
        throw new Error("File, conversation ID or encryption key is missing.");
    }

    // Match the private bucket's current limits.
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf",
        "audio/webm",
        "audio/ogg",
        "audio/mp4",
        "audio/mpeg"
    ];

    if (!allowedTypes.includes(file.type)) {
        throw new Error("Only photos, PDF files and voice messages are allowed.");
    }

    if (file.size > 20 * 1024 * 1024) {
        throw new Error("File must not exceed 20 MB.");
    }

    // Create a unique AES-GCM initialization vector.
    const iv = crypto.getRandomValues(new Uint8Array(12));

    // Shrink big photos first so they travel faster on mobile data.
    try { if (window.OqShrinkImage) file = await window.OqShrinkImage(file); } catch (e) { /* send the original */ }

    // Encrypt the file before uploading it.
    const originalData = await file.arrayBuffer();

    const encryptedData = await crypto.subtle.encrypt(
        {
            name: "AES-GCM",
            iv: iv
        },
        conversationKey,
        originalData
    );

    // Create a unique storage filename.
    const randomBytes = crypto.getRandomValues(new Uint8Array(16));

    const uniqueName = Array.from(randomBytes)
        .map(byte => byte.toString(16).padStart(2, "0"))
        .join("");

    // The first folder must be the conversation ID.
    const storagePath =
        conversationId + "/" + uniqueName + ".enc";

    // Upload encrypted bytes only.
    const { error } = await supabaseClient
        .storage
        .from("message-attachments")
        .upload(
            storagePath,
            encryptedData,
            {
                contentType: file.type,
                upsert: false
            }
        );

    if (error) throw error;

    // Return metadata for the encrypted message.
    return {
        path: storagePath,
        iv: oqaviraToBase64(iv),
        name: file.name,
        type: file.type,
        size: file.size
    };
};


// =====================================
// OQAVIRA SECURE ATTACHMENT DOWNLOAD
// =====================================

window.oqaviraDownloadAndDecryptAttachment = async function (
    attachment,
    conversationKey
) {
    if (!attachment || !conversationKey) {
        throw new Error("Attachment or conversation key is missing.");
    }

    const { data, error } = await supabaseClient
        .storage
        .from("message-attachments")
        .download(attachment.path);

    if (error) throw error;

    const encryptedData = await data.arrayBuffer();

    const iv = oqaviraFromBase64(attachment.iv);

    const decryptedData = await crypto.subtle.decrypt(
        {
            name: "AES-GCM",
            iv: iv
        },
        conversationKey,
        encryptedData
    );

    return new Blob(
        [decryptedData],
        { type: attachment.type }
    );
};

console.log("OQAVIRA secure attachment functions ready.");



/* =====================================
   OQAVIRA ECDH KEY WRAPPING
   VERSION 1
===================================== */

// Create a fresh conversation key.
// Keep rawKey only long enough to package it for recipients.
window.oqaviraCreateConversationKey = async function () {
    const rawKey = crypto.getRandomValues(new Uint8Array(32));

    const key = await crypto.subtle.importKey(
        "raw",
        rawKey,
        { name: "AES-GCM" },
        false,
        ["encrypt", "decrypt"]
    );

    return { key, rawKey };
};

window.oqaviraCreateDeviceKeyPackage = async function (
    recipientPublicKey,
    rawConversationKey,
    identity,
    conversationId,
    recipientDeviceId
) {
    if (
        !recipientPublicKey ||
        !rawConversationKey ||
        !identity?.privateKey ||
        !identity?.signingPrivateKey ||
        !identity?.deviceId ||
        !conversationId ||
        !recipientDeviceId
    ) {
        throw new Error("Missing key exchange information.");
    }

    const wrappingKey = await crypto.subtle.deriveKey(
        {
            name: "ECDH",
            public: recipientPublicKey
        },
        identity.privateKey,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt"]
    );

    const iv = crypto.getRandomValues(new Uint8Array(12));

    const additionalData = new TextEncoder().encode(
        "OQAVIRA-CHAT-KEY-V1|" + conversationId
    );

    const encryptedKey = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData },
        wrappingKey,
        rawConversationKey
    );

    const keyPackage = {
        iv: oqaviraToBase64(iv),
        data: oqaviraToBase64(encryptedKey),
        senderDeviceId: identity.deviceId,
        recipientDeviceId,
        version: 1
    };

    const signedData = oqaviraCanonicalJSON({
        conversationId,
        ...keyPackage
    });

    const signature = await crypto.subtle.sign(
        { name: "ECDSA", hash: "SHA-256" },
        identity.signingPrivateKey,
        new TextEncoder().encode(signedData)
    );

    return {
        ...keyPackage,
        keySignature: oqaviraToBase64(signature)
    };
};
window.oqaviraOpenDeviceKeyPackage = async function (
    keyPackage,
    senderPublicKey,
    senderSigningPublicKey,
    identity,
    conversationId,
    keyVersion = 1,
    options = {}
) {

    if (
        !keyPackage ||
        !senderPublicKey ||
        !senderSigningPublicKey ||
        !identity?.privateKey ||
        !conversationId
    ) {
        throw new Error("Missing key decryption information.");
    }

    if (
        keyPackage.recipientDeviceId !== identity.deviceId ||
        !keyPackage.keySignature
    ) {
        throw new Error("Invalid key package recipient or signature.");
    }

    const signedData = oqaviraCanonicalJSON({
        conversationId,
        iv: keyPackage.iv,
        data: keyPackage.data,
        senderDeviceId: keyPackage.senderDeviceId,
        recipientDeviceId: keyPackage.recipientDeviceId,
        version: keyPackage.version
    });

    const signatureValid = await crypto.subtle.verify(
        { name: "ECDSA", hash: "SHA-256" },
        senderSigningPublicKey,
        oqaviraFromBase64(keyPackage.keySignature),
        new TextEncoder().encode(signedData)
    );

    if (!signatureValid) {
        throw new Error("Key package signature verification failed.");
    }

    const wrappingKey = await crypto.subtle.deriveKey(
        {
            name: "ECDH",
            public: senderPublicKey
        },
        identity.privateKey,
        { name: "AES-GCM", length: 256 },
        false,
        ["decrypt"]
    );

    const rawKey = await crypto.subtle.decrypt(
        {
            name: "AES-GCM",
            iv: oqaviraFromBase64(keyPackage.iv),
            additionalData: new TextEncoder().encode(
                "OQAVIRA-CHAT-KEY-V1|" + conversationId
            )
        },
        
        wrappingKey,
        oqaviraFromBase64(keyPackage.data)
    );
    // Save the successfully decrypted key locally.
try {
    await window.oqaviraAddConversationKeyToLocalBackup(
        conversationId,
        rawKey,
        keyVersion
    );
if (!options.localOnly) {
    await window.oqaviraUploadEncryptedRecoveryBackup();
}
    console.log(
    options.localOnly
        ? "Conversation key saved to local backup only."
        : "Conversation key saved locally and synced to cloud."
);
} catch (backupError) {
    console.error(
        "Received conversation key backup/sync failed:",
        backupError.message
    );

    if (options.localOnly) {
        throw backupError;
    }
}
    return crypto.subtle.importKey(
        "raw",
        rawKey,      
                { name: "AES-GCM" },
        false,
        ["encrypt", "decrypt"]
    );
};


    
        
        


/* =====================================
   OQAVIRA PUBLIC
DEVICE KEY LOOKUP
===================================== */

window.oqaviraGetUserDeviceKeys = async function (targetUserId) {
    try {
        if (!targetUserId) {
            throw new Error("User ID is required.");
        }

        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;
        if (!authData.user) {
            throw new Error("Please log in first.");
        }

        const { data: devices, error } = await supabaseClient
            .from("user_device_keys")
            .select("*")
            .eq("user_id", targetUserId)
            .is("revoked_at", null);

        if (error) throw error;

        const verifiedDevices = [];

        for (const device of devices || []) {
            try {
                const signingKey = await crypto.subtle.importKey(
                    "jwk",
                    device.signing_public_key,
                    { name: "ECDSA", namedCurve: "P-256" },
                    true,
                    ["verify"]
                );


          const signedData = oqaviraCanonicalJSON({
    userId: device.user_id,
    deviceId: device.device_id,
    ecdhPublicKey: device.ecdh_public_key
});

                const valid = await crypto.subtle.verify(
                    { name: "ECDSA", hash: "SHA-256" },
                    
                    
            
                    
                    
                    
                    
                    
                    
                    
                    
                    signingKey,
                    oqaviraFromBase64(device.identity_signature),
                    new TextEncoder().encode(signedData)
                );

                if (!valid) continue;

                const ecdhKey = await crypto.subtle.importKey(
                    "jwk",
                    device.ecdh_public_key,
                    { name: "ECDH", namedCurve: "P-256" },
                    true,
                    []
                );

                verifiedDevices.push({
                    userId: device.user_id,
                    deviceId: device.device_id,
                    ecdhPublicKey: ecdhKey,
                    signingPublicKey: signingKey,
                    fingerprint: device.key_fingerprint
                });

            } catch (deviceError) {
                console.warn(
                    "A device key could not be verified:",
                    deviceError
                );
            }
        }

        console.log(
            "Verified device keys found:",
            verifiedDevices.length
        );

        return verifiedDevices;

    } catch (error) {
        console.error("Device key lookup failed:", error);
        throw error;
    }
};

console.log("OQAVIRA public device lookup ready.");


window.oqaviraCreateAndDistributeConversationKey =
async function (conversationId, recipientUserId, options) {
    options = options || {};
    try {
        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) throw new Error("Please log in.");

        if (!conversationId || !recipientUserId ||
            recipientUserId === user.id) {
            throw new Error("Invalid conversation participants.");
        }

        // Confirm both users belong to this conversation.
        const { data: members, error: memberError } =
            await supabaseClient
                .from("conversation_members")
                .select("user_id")
                .eq("conversation_id", conversationId);

        if (memberError) throw memberError;

        const memberIds = (members || []).map(m => m.user_id);

        if (
            !memberIds.includes(user.id) ||
            !memberIds.includes(recipientUserId)
        ) {
            throw new Error("Both users must belong to this conversation.");
        }

        // Load this account's complete local signing identity.
        const identity =
            await window.oqaviraEnsureSigningIdentity();

        if (!identity.verified || !identity.signingPrivateKey) {
            throw new Error("Your signing identity is not ready.");
        }

        // Load verified devices for both participants.
        const senderDevices =
            await window.oqaviraGetUserDeviceKeys(user.id);

        const recipientDevices =
            await window.oqaviraGetUserDeviceKeys(recipientUserId);

           
      const currentSenderDevice = senderDevices.find(
    device => device.deviceId === identity.deviceId
);

if (!currentSenderDevice) {
    throw new Error("Your current device is not registered.");
}

const allDevices = [
    currentSenderDevice,
    ...recipientDevices
];
        
        // The other person has not opened OQAVIRA on a phone yet. Like WhatsApp,
        // the message still goes now; their phone gets the key later.
        const pendingRecipient = !recipientDevices.length;

        if (pendingRecipient && !options.allowPending) {
            throw new Error("Recipient has no verified registered device.");
        }

        // Prevent accidentally replacing an existing conversation key.
        const { data: existing, error: existingError } =
            await supabaseClient
                .from("conversation_device_keys")
                .select("id")
                .eq("conversation_id", conversationId)
                .limit(1);

        if (existingError) throw existingError;

        if (existing && existing.length) {
            throw new Error(
                "Conversation keys already exist. Do not create a new key."
            );
        }

        // Create one random AES conversation key.
        const conversationKey =
            await window.oqaviraCreateConversationKey();

        const rows = [];

        // Encrypt the same key separately for every device.
        for (const device of allDevices) {
            const keyPackage =
                await window.oqaviraCreateDeviceKeyPackage(
                    device.ecdhPublicKey,
                    conversationKey.rawKey,
                    identity,
                    conversationId,
                    device.deviceId
                );

            rows.push({
                conversation_id: conversationId,
                sender_user_id: user.id,
                sender_device_id: identity.deviceId,
                recipient_user_id: device.userId,
                recipient_device_id: device.deviceId,
                encrypted_key: {
                    iv: keyPackage.iv,
                    data: keyPackage.data,
                    senderDeviceId: keyPackage.senderDeviceId,
                    recipientDeviceId: keyPackage.recipientDeviceId,
                    version: keyPackage.version
                },
                key_signature: keyPackage.keySignature,
                key_version: 1
            });
        }
        
        

        const { error: insertError } =
            await supabaseClient
                .from("conversation_device_keys")
                .insert(rows);
                

        if (insertError) throw insertError;
            // Save this user's conversation key locally and in the cloud.
        let backupSaved = false;
        let cloudBackupUploaded = false;

        try {
            backupSaved =
                await window.oqaviraAddConversationKeyToLocalBackup(
                    conversationId,
                    conversationKey.rawKey,
                    1
                );

            cloudBackupUploaded =
                await window.oqaviraUploadEncryptedRecoveryBackup();

        } catch (backupError) {
            console.error(
                "Conversation backup/sync failed:",
                backupError.message
            );
        }

        return {
            key: conversationKey.key,
            conversationId,
            pendingRecipient,
            devicePackagesCreated: rows.length,
            backupSaved,
            cloudBackupUploaded
        };

    } catch (error) {
        console.error(
            "Conversation key distribution failed:",
            error
        );
        throw error;
    }
};

console.log("OQAVIRA conversation key distribution ready.");
 
/* =====================================
   OQAVIRA RECOVER CONVERSATION KEY
   FROM RESTORED LOCAL BACKUP
   VERSION 1
===================================== */

window.oqaviraGetConversationKeyFromLocalBackup =
async function (conversationId) {

    let db;

    try {
        if (!conversationId) {
            throw new Error("Conversation ID is required.");
        }

        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
            throw new Error("Please log in first.");
        }

        // Open OQAVIRA's existing secure database.
        db = await new Promise((resolve, reject) => {

            const request = indexedDB.open(
                "OQAVIRA_SECURE_KEYS",
                1
            );

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        if (!db.objectStoreNames.contains("identities")) {
            throw new Error("Secure recovery storage is unavailable.");
        }

        const recordKey = "recovery-backup:" + user.id;

        // Retrieve the restored recovery record.
        const record = await new Promise((resolve, reject) => {

            const transaction = db.transaction(
                "identities",
                "readonly"
            );

            const request = transaction
                .objectStore("identities")
                .get(recordKey);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        if (
            !record ||
            record.userId !== user.id ||
            !record.key ||
            !record.localBackup
        ) {
            throw new Error(
                "No usable restored conversation backup was found."
            );
        }

        // Decrypt the locally stored conversation collection.
        const aad = new TextEncoder().encode(
            "OQAVIRA-LOCAL-BACKUP-V1|" + user.id
        );

        const decrypted = await crypto.subtle.decrypt(
            {
                name: "AES-GCM",
                iv: oqaviraFromBase64(record.localBackup.iv),
                additionalData: aad
            },
            record.key,
            oqaviraFromBase64(record.localBackup.ciphertext)
        );

        const backupData = JSON.parse(
            new TextDecoder().decode(decrypted)
        );

        if (
            backupData.version !== 1 ||
            backupData.userId !== user.id ||
            !backupData.conversations
        ) {
            throw new Error("Conversation backup verification failed.");
        }

        // Find the requested conversation.
        const savedConversation =
            backupData.conversations[conversationId];

        if (!savedConversation || !savedConversation.key) {
            throw new Error(
                "This conversation was not found in your recovery backup."
            );
        }

        // Convert the original key back into its binary form.
        const rawKey = oqaviraFromBase64(
            savedConversation.key
        );

        if (rawKey.length !== 32) {
            throw new Error("Recovered conversation key is invalid.");
        }

        // Import the original AES-GCM conversation key.
        const conversationKey = await crypto.subtle.importKey(
            "raw",
            rawKey,
            {
                name: "AES-GCM",
                length: 256
            },
            false,
            ["encrypt", "decrypt"]
        );

        console.log(
            "Conversation key recovered from local backup."
        );

        return conversationKey;

    } catch (error) {

        console.error(
            "Local conversation-key recovery failed:",
            error
        );

        throw error;

    } finally {

        if (db) db.close();

    }
};

console.log("OQAVIRA local conversation-key recovery ready.");

window.oqaviraGetConversationKey = async function (
    conversationId,
    options = {}
) {

try {
        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
            throw new Error("Please log in first.");
        }

        const identity =
            await window.oqaviraEnsureSigningIdentity();

        if (!identity || !identity.deviceId) {
            throw new Error("Device identity is not ready.");
        }

        const { data: packages, error } = await supabaseClient
        
            .from("conversation_device_keys")
            .select("*")
            .eq("conversation_id", conversationId)
            .eq("recipient_user_id", user.id)
            .eq("recipient_device_id", identity.deviceId)
            .order("created_at", { ascending: false })
            .limit(1);
      if (error) {
    throw error;
}

if (!packages || packages.length === 0) {

    console.warn(
        "No Supabase device key found. Checking local recovery backup..."
    );

    return await window.oqaviraGetConversationKeyFromLocalBackup(
        conversationId
    );
} 
        const keyRow = packages[0];

        const senderDevices =
            await window.oqaviraGetUserDeviceKeys(
                keyRow.sender_user_id
            );

        const senderDevice = senderDevices.find(
            device =>
                device.deviceId === keyRow.sender_device_id
        );

        if (!senderDevice) {
            throw new Error(
                "Sender device could not be verified."
            );
        }

        const encryptedPackage = {
            ...keyRow.encrypted_key,
            keySignature: keyRow.key_signature
        };

        const conversationKey =
    await window.oqaviraOpenDeviceKeyPackage(
        encryptedPackage,
        senderDevice.ecdhPublicKey,
        senderDevice.signingPublicKey,
        identity,
        conversationId,
        keyRow.key_version,
        options
    );

        console.log("Conversation key retrieved successfully.");

        return conversationKey;

    } catch (error) {
        console.error(
            "Conversation key retrieval failed:",
            error
        );

        throw error;
    }
};

console.log("OQAVIRA conversation key retrieval ready.");
// REBUILD LOCAL ENCRYPTED CONVERSATION BACKUP
window.oqaviraRebuildLocalRecoveryBackup = async function () {

    const { data: authData, error: authError } =
        await supabaseClient.auth.getUser();

    if (authError) throw authError;

    const user = authData.user;

    if (!user) {
        throw new Error("Please log in first.");
    }

    const identity =
        await window.oqaviraEnsureSigningIdentity();

    if (!identity || !identity.deviceId) {
        throw new Error("Device identity is unavailable.");
    }

    if (identity.userId !== user.id) {
        throw new Error("Device identity does not match this account.");
    }

    const { data: packages, error } =
        await supabaseClient
            .from("conversation_device_keys")
            .select("conversation_id")
            .eq("recipient_user_id", user.id)
            .eq("recipient_device_id", identity.deviceId);

    if (error) throw error;

    const conversationIds = [
        ...new Set(
            (packages || [])
                .map(item => item.conversation_id)
                .filter(Boolean)
        )
    ];

    if (!conversationIds.length) {
        throw new Error(
            "No existing conversation keys were found for this device."
        );
    }

    let successful = 0;
    let failed = 0;

    for (const conversationId of conversationIds) {

        try {

   await window.oqaviraGetConversationKey(
    conversationId,
    { localOnly: true }
);

// Confirm the key can actually be read from the encrypted backup.
await window.oqaviraGetConversationKeyFromLocalBackup(
    conversationId
);

successful++;
        } catch (error) {

            failed++;

            console.warn(
                "Could not recover one conversation key:",
                error.message
            );
        }
    }

    return {
        total: conversationIds.length,
        successful,
        failed
    };
};

console.log("OQAVIRA local recovery rebuild function ready.");
// CONNECT LOCAL RECOVERY BACKUP REBUILD BUTTON
const rebuildLocalBackupBtn = document.getElementById(
    "rebuildLocalRecoveryBackupBtn"
);

const rebuildBackupStatus = document.getElementById(
    "rebuildRecoveryBackupStatus"
);

if (rebuildLocalBackupBtn && rebuildBackupStatus) {

    rebuildLocalBackupBtn.addEventListener("click", async function () {

        rebuildLocalBackupBtn.disabled = true;
        rebuildBackupStatus.textContent =
            "Rebuilding encrypted local backup. Please wait...";

        try {

            const result =
                await window.oqaviraRebuildLocalRecoveryBackup();

            rebuildBackupStatus.textContent =
                `Finished: ${result.successful} of ${result.total} conversations saved. ${result.failed} failed.`;

        } catch (error) {

            console.error("Recovery rebuild failed:", error);

            rebuildBackupStatus.textContent =
                "Rebuild failed: " + error.message;

        } finally {

            rebuildLocalBackupBtn.disabled = false;

        }

    });

}


window.testOqaviraMessagingEncryption = async function () {
    try {
        // Generate a temporary test key
        const testKey = await crypto.subtle.generateKey(
            {
                name: "AES-GCM",
                length: 256
            },
            false,
            ["encrypt", "decrypt"]
        );

        const originalMessage = "Hello from OQAVIRA!";

        // Encrypt
        const encrypted = await window.oqaviraEncryptMessage(
            originalMessage,
            testKey
        );

        // Decrypt
        const decrypted = await window.oqaviraDecryptMessage(
            encrypted.ciphertext,
            testKey
        );

        if (decrypted !== originalMessage) {
            throw new Error("Message verification failed.");
        }

        console.log("OQAVIRA encryption test passed.");
        return true;

    } catch (error) {
        console.error("OQAVIRA encryption test failed:", error);
        return false;
    }
};



window.testOqaviraKeyExchange = async function () {
    try {
        const userA = await crypto.subtle.generateKey(
            { name: "ECDH", namedCurve: "P-256" },
            false,
            ["deriveKey"]
        );

        const userB = await crypto.subtle.generateKey(
            { name: "ECDH", namedCurve: "P-256" },
            false,
            ["deriveKey"]
        );

        const sharedKeyA = await crypto.subtle.deriveKey(
            { name: "ECDH", public: userB.publicKey },
            userA.privateKey,
            { name: "AES-GCM", length: 256 },
            false,
            ["encrypt", "decrypt"]
        );

        const sharedKeyB = await crypto.subtle.deriveKey(
            { name: "ECDH", public: userA.publicKey },
            userB.privateKey,
            { name: "AES-GCM", length: 256 },
            false,
            ["encrypt", "decrypt"]
        );

        const encrypted = await window.oqaviraEncryptMessage(
            "Secure hello from User A",
            sharedKeyA
        );

        const decrypted = await window.oqaviraDecryptMessage(
            encrypted.ciphertext,
            sharedKeyB
        );

        if (decrypted !== "Secure hello from User A") {
            throw new Error("Shared-key verification failed.");
        }

        console.log("OQAVIRA key exchange test passed.");
        return true;

    } catch (error) {
        console.error("OQAVIRA key exchange test failed:", error);
        return false;
    }
};






window.testOqaviraRecoveryKey = async function () {

    try {
        const testPhrase =
            window.generateOqaviraRecoveryPhrase();

        const key =
            await window.deriveOqaviraRecoveryKey(testPhrase);

        const iv = crypto.getRandomValues(new Uint8Array(12));

        const data = new TextEncoder().encode(
            "OQAVIRA security test"
        );

        const encrypted = await crypto.subtle.encrypt(
            { name: "AES-GCM", iv },
            key,
            data
        );

        const decrypted = await crypto.subtle.decrypt(
            { name: "AES-GCM", iv },
            key,
            encrypted
        );

        const result = new TextDecoder().decode(decrypted);

        if (result !== "OQAVIRA security test") {
            throw new Error("Decryption test failed.");
        }

        console.log("OQAVIRA recovery-key test passed.");
        return true;

    } catch (error) {
        console.error("Recovery-key test failed:", error);
        return false;
    }
};
const openRecoverySetupBtn =
    document.getElementById("openRecoverySetupBtn");

const recoveryPhrasePanel =
    document.getElementById("recoveryPhrasePanel");

if (openRecoverySetupBtn && recoveryPhrasePanel) {
    openRecoverySetupBtn.addEventListener("click", async function () {

        recoveryPhrasePanel.classList.toggle("hidden");

        const restoreCard = document.getElementById("restoreRecoveryCard");

        if (!recoveryPhrasePanel.classList.contains("hidden")) {
            restoreCard?.classList.remove("hidden");

            if (window.oqaviraLoadRecoveryQuestions) {
                await window.oqaviraLoadRecoveryQuestions();
            }
        }

    });
}
// TEMPORARY READ-ONLY RECOVERY BACKUP CHECK
const checkRecoveryBackupBtn =
    document.getElementById("checkRecoveryBackupBtn");

const recoveryBackupCheckStatus =
    document.getElementById("recoveryBackupCheckStatus");

if (checkRecoveryBackupBtn && recoveryBackupCheckStatus) {

    checkRecoveryBackupBtn.addEventListener("click", async function () {

        recoveryBackupCheckStatus.textContent = "Checking backup...";

        try {
            const { data, error } =
                await supabaseClient.auth.getUser();

            if (error) throw error;

            const user = data.user;

            if (!user) {
                throw new Error("Please log in first.");
            }

            const db = await new Promise((resolve, reject) => {
                const request = indexedDB.open(
                    "OQAVIRA_SECURE_KEYS",
                    1
                );

                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });

            if (!db.objectStoreNames.contains("identities")) {
                db.close();
                throw new Error("Local recovery storage is unavailable.");
            }

            const record = await new Promise((resolve, reject) => {
                const transaction = db.transaction(
                    "identities",
                    "readonly"
                );

                const request = transaction
                    .objectStore("identities")
                    .get("recovery-backup:" + user.id);

                request.onsuccess = () => resolve(request.result);
                request.onerror = () => reject(request.error);
            });

            db.close();

            if (!record || record.userId !== user.id) {
                recoveryBackupCheckStatus.textContent =
                    "No recovery backup record found on this device.";
                return;
            }

            recoveryBackupCheckStatus.textContent =
                "Record found. Recovery key: " +
                (record.key ? "Present" : "Missing") +
                ". Encrypted backup: " +
                (record.localBackup ? "Present" : "Missing") +
                ". Salt: " +
                (record.salt ? "Present" : "Missing") + ".";
        } catch (error) {
            console.error("Recovery diagnostic failed:", error);

            recoveryBackupCheckStatus.textContent =
                "Check failed: " + error.message;
        }
    });
}
/* =====================================
   OQAVIRA RECOVERY PHRASE SCREEN
===================================== */

let oqaviraCurrentRecoveryPhrase = null;



/* =====================================
   OQAVIRA LOCAL RECOVERY KEY STORAGE
   VERSION 1
===================================== */

window.oqaviraSaveLocalRecoveryBackupKey =
async function (phrase) {

    let db;

    try {
        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
            throw new Error("Please log in first.");
        }

        if (!window.isSecureContext) {
            throw new Error("A secure browser connection is required.");
        }

        // Generate a unique salt for this backup key.
        const salt = crypto.getRandomValues(
            new Uint8Array(16)
        );

        // Derive a non-exportable AES-GCM key.
        const backupKey =
            await window.oqaviraDeriveBackupKey(
                phrase,
                salt
            );

        // Open the existing local key database.
        db = await new Promise((resolve, reject) => {

            const request = indexedDB.open(
                "OQAVIRA_SECURE_KEYS",
                1
            );

            request.onupgradeneeded = function () {
                const database = request.result;

                if (!database.objectStoreNames.contains("identities")) {
                    database.createObjectStore("identities");
                }
            };

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        const recordKey =
            "recovery-backup:" + user.id;

        // Never silently replace an existing recovery key.
        const existing = await new Promise((resolve, reject) => {

            const transaction = db.transaction(
                "identities",
                "readonly"
            );

            const request = transaction
                .objectStore("identities")
                .get(recordKey);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        if (existing) {
            throw new Error(
                "A recovery backup key already exists on this device."
            );
        }
        
// Create the same 256-bit key as the existing V1 backup key.
const seed = await window.oqaviraBip39.mnemonicToSeed(
    phrase.trim().normalize("NFKD")
);

const baseKey = await crypto.subtle.importKey(
    "raw",
    seed,
    "HKDF",
    false,
    ["deriveBits"]
);

const rawRecoveryKey = await crypto.subtle.deriveBits(
    {
        name: "HKDF",
        hash: "SHA-256",
        salt: salt,
        info: new TextEncoder().encode(
            "OQAVIRA-RECOVERY-BACKUP-V1"
        )
    },
    baseKey,
    256
);

// Store the encrypted key on the server for V2 restoration.
const { error: wrappedKeyError } =
    await supabaseClient.functions.invoke(
        "recovery-security",
        {
            body: {
                action: "save_wrapped_key",
                recovery_key_base64: oqaviraToBase64(rawRecoveryKey),
                key_salt_base64: oqaviraToBase64(salt)
            }
        }
    );

if (wrappedKeyError) {
    throw wrappedKeyError;
}


        const record = {
            userId: user.id,
            key: backupKey,
            salt: salt,
            version: 1,
            createdAt: new Date().toISOString()
        };

        await new Promise((resolve, reject) => {

            const transaction = db.transaction(
                "identities",
                "readwrite"
            );

            transaction.objectStore("identities").put(
                record,
                recordKey
            );

            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
        });

        return true;

    } finally {
        if (db) db.close();
    }
};

console.log("OQAVIRA local recovery key storage ready.");

/* =====================================
   OQAVIRA LOCAL ENCRYPTED KEY BACKUP
   VERSION 1
===================================== */

window.oqaviraAddConversationKeyToLocalBackup =
async function (conversationId, rawKey, keyVersion = 1) {

    if (!conversationId || !rawKey) {
        throw new Error("Conversation backup data is missing.");
    }

    let db;

    try {
        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) throw new Error("Please log in first.");

        db = await new Promise((resolve, reject) => {
            const request = indexedDB.open(
                "OQAVIRA_SECURE_KEYS",
                1
            );

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        const recordKey = "recovery-backup:" + user.id;

        const record = await new Promise((resolve, reject) => {
            const transaction = db.transaction(
                "identities",
                "readonly"
            );

            const request = transaction
                .objectStore("identities")
                .get(recordKey);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        if (!record || !record.key || !record.salt) {
            throw new Error(
                "Set up your recovery key before creating backups."
            );
        }

        const aad = new TextEncoder().encode(
            "OQAVIRA-LOCAL-BACKUP-V1|" + user.id
        );

        let backupData = {
            version: 1,
            userId: user.id,
            conversations: {}
        };

        // Restore the previous encrypted local collection.
        if (record.localBackup) {
            const previous = await crypto.subtle.decrypt(
                {
                    name: "AES-GCM",
                    iv: oqaviraFromBase64(record.localBackup.iv),
                    additionalData: aad
                },
                record.key,
                oqaviraFromBase64(record.localBackup.ciphertext)
            );

            backupData = JSON.parse(
                new TextDecoder().decode(previous)
            );
        }

        // Add or update this conversation's key.
        backupData.conversations[conversationId] = {
            key: oqaviraToBase64(new Uint8Array(rawKey)),
            keyVersion: keyVersion,
            savedAt: new Date().toISOString()
        };

        const iv = crypto.getRandomValues(
            new Uint8Array(12)
        );

        const encrypted = await crypto.subtle.encrypt(
            {
                name: "AES-GCM",
                iv,
                additionalData: aad
            },
            record.key,
            new TextEncoder().encode(
                JSON.stringify(backupData)
            )
        );

        // Save ciphertext only. Never save plaintext backupData.
        record.localBackup = {
            iv: oqaviraToBase64(iv),
            ciphertext: oqaviraToBase64(
                new Uint8Array(encrypted)
            ),
            version: 1,
            updatedAt: new Date().toISOString()
        };

        await new Promise((resolve, reject) => {
            const transaction = db.transaction(
                "identities",
                "readwrite"
            );

            transaction.objectStore("identities").put(
                record,
                recordKey
            );

            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);
        });

        console.log(
            "Conversation key added to encrypted local backup."
        );

        return true;

    } finally {
        if (db) db.close();
    }
};


/* =====================================
   OQAVIRA ADD NEW DEVICE TO EXISTING
   ENCRYPTED CONVERSATION
===================================== */

window.oqaviraAddDeviceToExistingConversation =
async function (conversationId, recipientUserId) {

    let db;

    try {
        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) throw new Error("Please log in first.");

        if (!conversationId || !recipientUserId ||
            recipientUserId === user.id) {
            throw new Error("Invalid conversation information.");
        }

        // Confirm both users belong to this conversation.
        const { data: members, error: memberError } =
            await supabaseClient
                .from("conversation_members")
                .select("user_id")
                .eq("conversation_id", conversationId);

        if (memberError) throw memberError;

        const memberIds = (members || []).map(m => m.user_id);

        if (!memberIds.includes(user.id) ||
            !memberIds.includes(recipientUserId)) {
            throw new Error("Conversation membership could not be verified.");
        }

        // Load the existing device identity.
        const identity =
            await window.oqaviraEnsureSigningIdentity();

        if (!identity?.verified ||
            !identity.privateKey ||
            !identity.signingPrivateKey) {
            throw new Error("Your verified device identity is not ready.");
        }

        // Confirm this sender device is registered.
        const senderDevices =
            await window.oqaviraGetUserDeviceKeys(user.id);

        const senderDevice = senderDevices.find(
            device => device.deviceId === identity.deviceId
        );

        if (!senderDevice) {
            throw new Error("Your current device is not verified.");
        }

        // Find the recipient's verified devices.
        const recipientDevices =
            await window.oqaviraGetUserDeviceKeys(recipientUserId);

        if (!recipientDevices.length) {
            throw new Error("Recipient has no verified registered device.");
        }

        // Open the existing encrypted local backup.
        db = await new Promise((resolve, reject) => {
            const request = indexedDB.open(
                "OQAVIRA_SECURE_KEYS",
                1
            );

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        const record = await new Promise((resolve, reject) => {
            const request = db
                .transaction("identities", "readonly")
                .objectStore("identities")
                .get("recovery-backup:" + user.id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        if (!record?.key || !record?.localBackup) {
            throw new Error(
                "No encrypted local conversation backup is available on this device."
            );
        }

        const aad = new TextEncoder().encode(
            "OQAVIRA-LOCAL-BACKUP-V1|" + user.id
        );

        const decryptedBackup = await crypto.subtle.decrypt(
            {
                name: "AES-GCM",
                iv: oqaviraFromBase64(record.localBackup.iv),
                additionalData: aad
            },
            record.key,
            oqaviraFromBase64(record.localBackup.ciphertext)
        );

        const backupData = JSON.parse(
            new TextDecoder().decode(decryptedBackup)
        );

        if (backupData.userId !== user.id) {
            throw new Error("Backup account verification failed.");
        }

        const savedConversation =
            backupData.conversations?.[conversationId];

        if (!savedConversation?.key) {
            throw new Error(
                "This device does not have the existing conversation key in its backup."
            );
        }

        const rawConversationKey =
            oqaviraFromBase64(savedConversation.key);

        const keyVersion =
            savedConversation.keyVersion || 1;

        // Find devices that do not already have a key package.
        const { data: existingPackages, error: packageError } =
            await supabaseClient
                .from("conversation_device_keys")
                .select("recipient_device_id")
                .eq("conversation_id", conversationId)
                .eq("recipient_user_id", recipientUserId);

        if (packageError) throw packageError;

        const existingDeviceIds = new Set(
            (existingPackages || []).map(
                item => item.recipient_device_id
            )
        );

        const newDevices = recipientDevices.filter(
            device => !existingDeviceIds.has(device.deviceId)
        );

        if (!newDevices.length) {
            return {
                added: 0,
                message: "All verified recipient devices already have key packages."
            };
        }

        const rows = [];

        // Wrap the SAME existing key for each missing device.
        for (const device of newDevices) {
            const keyPackage =
                await window.oqaviraCreateDeviceKeyPackage(
                    device.ecdhPublicKey,
                    rawConversationKey,
                    identity,
                    conversationId,
                    device.deviceId
                );

            rows.push({
                conversation_id: conversationId,
                sender_user_id: user.id,
                sender_device_id: identity.deviceId,
                recipient_user_id: recipientUserId,
                recipient_device_id: device.deviceId,
                encrypted_key: {
                    iv: keyPackage.iv,
                    data: keyPackage.data,
                    senderDeviceId: keyPackage.senderDeviceId,
                    recipientDeviceId: keyPackage.recipientDeviceId,
                    version: keyPackage.version
                },
                key_signature: keyPackage.keySignature,
                key_version: keyVersion
            });
        }

        const { error: insertError } =
            await supabaseClient
                .from("conversation_device_keys")
                .insert(rows);

        if (insertError) throw insertError;

        console.log(
            "Existing conversation key securely added to new device(s):",
            rows.length
        );

        return {
            added: rows.length,
            message: "Existing conversation key distributed successfully."
        };

    } catch (error) {
        console.error(
            "Adding device to existing conversation failed:",
            error
        );

        throw error;

    } finally {
        if (db) db.close();
    }
};

console.log("OQAVIRA existing conversation device sharing ready.");

/* =====================================
   OQAVIRA CLOUD ENCRYPTED BACKUP
   VERSION 1
===================================== */

window.oqaviraUploadEncryptedRecoveryBackup =
async function () {
    let db;

    try {
        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;
        if (!user) throw new Error("Please log in first.");

        const identity =
            await window.oqaviraGetOrCreateDeviceIdentity();

        if (!identity.deviceId) {
            throw new Error("Device identity is missing.");
        }

        const { data: device, error: deviceError } =
            await supabaseClient
                .from("user_device_keys")
                .select("device_id")
                .eq("user_id", user.id)
                .eq("device_id", identity.deviceId)
                .is("revoked_at", null)
                .maybeSingle();

        if (deviceError) throw deviceError;

        if (!device) {
            throw new Error("Device is not registered or has been revoked.");
        }

        db = await new Promise((resolve, reject) => {
            const request = indexedDB.open(
                "OQAVIRA_SECURE_KEYS", 1
            );

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        const record = await new Promise((resolve, reject) => {
            const request = db
                .transaction("identities", "readonly")
                .objectStore("identities")
                .get("recovery-backup:" + user.id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });

        if (!record || !record.localBackup || !record.salt) {
            throw new Error("No encrypted local backup is available.");
        }

        const { data: existing, error: readError } =
            await supabaseClient
                .from("user_encrypted_backups")
                .select("revision")
                .eq("user_id", user.id)
                .maybeSingle();

        if (readError) throw readError;

        const nextRevision = existing
            ? Number(existing.revision) + 1
            : 1;

        const payload = {
            version: record.localBackup.version,
            salt: oqaviraToBase64(
                new Uint8Array(record.salt)
            ),
            iv: record.localBackup.iv,
            ciphertext: record.localBackup.ciphertext,
            encryptedAt: record.localBackup.updatedAt
        };

        const { error: uploadError } =
            await supabaseClient
                .from("user_encrypted_backups")
                .upsert({
                    user_id: user.id,
                    device_id: identity.deviceId,
                    encrypted_payload: JSON.stringify(payload),
                    backup_version: 1,
                    revision: nextRevision,
                    updated_at: new Date().toISOString()
                }, {
                    onConflict: "user_id"
                });

        if (uploadError) throw uploadError;

        console.log(
            "OQAVIRA encrypted cloud backup uploaded. Revision:",
            nextRevision
        );

        return true;

    } catch (error) {
        console.error(
            "OQAVIRA cloud backup upload failed:",
            error.message
        );

        throw error;

    } finally {
        if (db) db.close();
    }
};


const generateRecoveryBtn =
    document.getElementById("generateRecoveryPhraseBtn");

const recoveryDisplay =
    document.getElementById("recoveryPhraseDisplay");

const recoveryWordsGrid =
    document.getElementById("recoveryWordsGrid");

const recoverySavedCheck =
    document.getElementById("recoveryPhraseSavedCheck");

const continueRecoveryBtn =
    document.getElementById("continueRecoveryVerificationBtn");

const recoveryStatus =
    document.getElementById("recoveryPhraseStatus");

if (generateRecoveryBtn) {

    generateRecoveryBtn.addEventListener("click", function () {

        try {
            oqaviraCurrentRecoveryPhrase =
                window.generateOqaviraRecoveryPhrase();

            const words =
                oqaviraCurrentRecoveryPhrase.split(" ");

            recoveryWordsGrid.innerHTML = "";

            words.forEach(function (word, index) {

                const wordItem = document.createElement("div");

                wordItem.className = "recovery-word";
                wordItem.textContent =
                    (index + 1) + ". " + word;

                recoveryWordsGrid.appendChild(wordItem);

            });

            recoveryDisplay.classList.remove("hidden");
            recoverySavedCheck.checked = false;
            continueRecoveryBtn.disabled = true;

            recoveryStatus.textContent =
                "Your recovery phrase has been generated on this device.";

            generateRecoveryBtn.disabled = true;

        } catch (error) {

            recoveryStatus.textContent =
                "Could not generate your recovery phrase. Please try again.";

            console.error(error);

        }

    });

}


/* =====================================
   OQAVIRA RECOVERY PHRASE VERIFICATION
===================================== */


if (continueRecoveryBtn) {

    continueRecoveryBtn.addEventListener("click", async function () {

        if (!oqaviraCurrentRecoveryPhrase) {
            recoveryStatus.textContent =
                "Generate your recovery phrase first.";
            return;
        }

        if (!recoveryPhraseVerified) {
            recoveryStatus.textContent =
                "Please verify your three recovery words first.";
            return;
        }

        continueRecoveryBtn.disabled = true;

        recoveryStatus.textContent =
            "Setting up your encrypted recovery key...";

        try {

            await window.oqaviraSaveLocalRecoveryBackupKey(
                oqaviraCurrentRecoveryPhrase
            );

            // Do not keep the phrase in this JavaScript variable.
            oqaviraCurrentRecoveryPhrase = null;

            recoveryStatus.textContent =
                "Recovery key created and saved securely on this device.";

            console.log(
                "OQAVIRA local recovery key setup passed."
            );

        } catch (error) {

            console.error(
                "OQAVIRA recovery setup failed:",
                error.message
            );

            recoveryStatus.textContent =
                error.message ||
                "Recovery setup failed. Please try again.";

            continueRecoveryBtn.disabled = false;
        }

    });

}


const recoveryVerificationPanel =
    document.getElementById("recoveryVerificationPanel");

const recoveryVerificationQuestions =
    document.getElementById("recoveryVerificationQuestions");

const verifyRecoveryPhraseBtn =
    document.getElementById("verifyRecoveryPhraseBtn");

const recoveryVerificationStatus =
    document.getElementById("recoveryVerificationStatus");



 let recoveryVerificationPositions = [];
let recoveryPhraseVerified = false;

if (recoverySavedCheck) {


    recoverySavedCheck.addEventListener("change", function () {
    
 if (!recoverySavedCheck.checked) {
    recoveryPhraseVerified = false;
    continueRecoveryBtn.disabled = true;
    recoveryVerificationPanel.classList.add("hidden");
    return;
}   

           if (!oqaviraCurrentRecoveryPhrase) return;

recoveryPhraseVerified = false;
continueRecoveryBtn.disabled = true;
        const words = oqaviraCurrentRecoveryPhrase.split(" ");

        recoveryVerificationPositions = [];
while (recoveryVerificationPositions.length < 3) {

    const randomValues = new Uint32Array(1);
    crypto.getRandomValues(randomValues);

    const limit = Math.floor(0x100000000 / 24) * 24;

    if (randomValues[0] >= limit) {
        continue;
    }

    const position = randomValues[0] % 24;

    if (!recoveryVerificationPositions.includes(position)) {
        recoveryVerificationPositions.push(position);
    }
 }       recoveryVerificationPositions.sort((a, b) => a - b);

        recoveryVerificationQuestions.innerHTML = "";
       recoveryVerificationPositions.forEach(function (position) {

            const label = document.createElement("label");
            label.textContent = "Word " + (position + 1);
            
            
const input = document.createElement("textarea");
input.rows = 1;
input.style.resize = "none";
            
            
            
            input.id = "recoveryAnswer" + position;
            input.autocomplete = "off";
            input.spellcheck = false;

            label.appendChild(input);
            recoveryVerificationQuestions.appendChild(label);

        });

        recoveryVerificationPanel.classList.remove("hidden");
        recoveryVerificationStatus.textContent = "";

    });

}

if (verifyRecoveryPhraseBtn) {

    verifyRecoveryPhraseBtn.addEventListener("click", async function () {

        if (!oqaviraCurrentRecoveryPhrase) return;

        const words = oqaviraCurrentRecoveryPhrase.split(" ");

        const correct = recoveryVerificationPositions.every(function (position) {

            const input =
                document.getElementById("recoveryAnswer" + position);

            return input &&
                input.value.trim().toLowerCase() === words[position];
        });

        if (!correct) {
            recoveryPhraseVerified = false;
            continueRecoveryBtn.disabled = true;

            recoveryVerificationStatus.textContent =
                "One or more words are incorrect. Please try again.";

            recoveryVerificationStatus.style.color = "red";
            return;
        }

        verifyRecoveryPhraseBtn.disabled = true;

        recoveryVerificationStatus.textContent =
            "Saving your recovery configuration...";

        try {

            const { error } = await supabaseClient.functions.invoke(
                "recovery-security",
                {
                   
                   
           body: {
    action: "save_positions",

    word_positions: recoveryVerificationPositions,

    word_answers: recoveryVerificationPositions.map(
        function (position) {
            const input = document.getElementById(
                "recoveryAnswer" + position
            );

            return input.value.trim().toLowerCase();
        }
    )
}        
}
);                
                   
                   
                   
                   
                   
            
            if (error) {
                throw error;
            }

            recoveryPhraseVerified = true;
            continueRecoveryBtn.disabled = false;

            recoveryVerificationStatus.textContent =
                "Three recovery words verified and positions saved successfully.";

            recoveryVerificationStatus.style.color = "green";

        } catch (error) {

            recoveryPhraseVerified = false;
            continueRecoveryBtn.disabled = true;

            console.error("Recovery position save failed:", error);

            recoveryVerificationStatus.textContent =
                "Could not save recovery configuration. Please try again.";

            recoveryVerificationStatus.style.color = "red";

        } finally {

            verifyRecoveryPhraseBtn.disabled = false;

        }

    });

}

/* =========================================
   OQAVIRA HELP CENTRE
========================================= */

const openHelpCentreBtn =
    document.getElementById("openHelpCentreBtn");

const closeHelpCentreBtn =
    document.getElementById("closeHelpCentreBtn");

const helpCentrePage =
    document.getElementById("helpCentrePage");

const helpSearchInput =
    document.getElementById("helpSearchInput");

const helpTopicCards =
    document.querySelectorAll(".help-topic-card");


// OPEN HELP CENTRE
if (openHelpCentreBtn && helpCentrePage) {

    openHelpCentreBtn.addEventListener("click", function () {

        helpCentrePage.classList.remove("hidden");

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    });

}


// CLOSE HELP CENTRE
if (closeHelpCentreBtn && helpCentrePage) {

    closeHelpCentreBtn.addEventListener("click", function () {

        helpCentrePage.classList.add("hidden");

    });

}


// SEARCH HELP TOPICS
if (helpSearchInput) {

    helpSearchInput.addEventListener("input", function () {

        const searchText =
            helpSearchInput.value.trim().toLowerCase();

        helpTopicCards.forEach(function (card) {

            const topicText =
                card.textContent.toLowerCase();

            card.classList.toggle(
                "hidden",
                !topicText.includes(searchText)
            );

        });

    });

}
/* =========================================
   OQAVIRA HELP TOPIC CONTENT
========================================= */

const helpTopicDetails =
    document.getElementById("helpTopicDetails");

const helpTopicTitle =
    document.getElementById("helpTopicTitle");

const helpTopicContent =
    document.getElementById("helpTopicContent");

const backToHelpTopics =
    document.getElementById("backToHelpTopics");

const helpTopicList =
    document.querySelector(".help-topic-list");

const helpContactCard =
    document.querySelector(".help-contact-card");

const helpSearchBox =
    document.querySelector(".help-search-box");

const helpTopicsHeading =
    document.querySelector(".help-centre-content > h2");


const helpArticles = {

    "Account & Profile": [
        {
            question: "How do I create an OQAVIRA account?",
            answer: "Choose Get Started, select your intended roles, and complete the registration form with your details."
        },
        {
            question: "How do I log in?",
            answer: "Open the Login page and enter the email address and password linked to your account."
        },
        {
            question: "What if I forget my password?",
            answer: "Use the Forgot Password option on the login screen to request a password reset link."
        },
        {
            question: "Can I use more than one role?",
            answer: "Yes. OQAVIRA allows users to request multiple supported roles. Some roles require approval."
        }
    ],

    "Jobs & Applications": [
        {
            question: "How do I find a job?",
            answer: "Open the Jobs section and browse available opportunities. You can search by keywords, category and location."
        },
        {
            question: "How do I apply for a job?",
            answer: "Open a job listing, review its details, complete the application form and submit your CV where required."
        },
        {
            question: "How can I track my applications?",
            answer: "Open My Applications from your dashboard to review your submitted applications."
        },
        {
            question: "How can I contact an employer?",
            answer: "When an application conversation is available, you can use OQAVIRA Messages to communicate with the employer."
        }
    ],

    "Services & Bookings": [
        {
            question: "How do I find a service provider?",
            answer: "Open Services, browse the available listings, or search by service category and location."
        },
        {
            question: "How do I request a service?",
            answer: "Select a service, provide your preferred date and location, add any relevant message, and submit your booking request."
        },
        {
            question: "How do I become a service provider?",
            answer: "Request the Service Provider role. After approval, you can access the provider features and submit your service listing."
        },
        {
            question: "What does provider verification mean?",
            answer: "Verification involves submitting professional details and documents for review. Look for the verification status shown by OQAVIRA."
        }
    ],

    "Messaging & Security": [
        {
            question: "How do I send a message?",
            answer: "Open Messages, select an existing conversation or use New to find another OQAVIRA user."
        },
        {
            question: "Are my conversations private?",
            answer: "OQAVIRA is designed to protect private conversations using encryption. Keep your account and device secure."
        },
        {
            question: "What is the recovery phrase?",
            answer: "It is a 24-word phrase intended to help restore access to your backed-up encryption keys. Store it somewhere safe and private."
        },
        {
            question: "What happens if I lose my recovery phrase?",
            answer: "If you lose both your device and recovery phrase, your encrypted conversations cannot be recovered. Never share your phrase with anyone."
        }
    ],

    "Safety & Privacy": [
        {
            question: "How can I stay safe when using OQAVIRA?",
            answer: "Check provider and employer information carefully. Discuss important details before making commitments, and be cautious of unusual payment requests."
        },
        {
            question: "What should I do if I suspect a scam?",
            answer: "Stop communicating if you feel unsafe. Keep relevant evidence and report the account or incident through an available OQAVIRA reporting channel."
        },
        {
            question: "Should I share my password or recovery phrase?",
            answer: "No. Never share your password, recovery phrase or private account credentials with anyone."
        },
        {
            question: "How does OQAVIRA handle my personal information?",
            answer: "Please refer to the published OQAVIRA Privacy Policy for details about personal information and how it is handled."
        }
    ]

};


// OPEN A HELP TOPIC
helpTopicCards.forEach(function (card) {

    card.addEventListener("click", function () {

        const topicName =
            card.querySelector("strong").textContent.trim();

        const questions = helpArticles[topicName];

        if (!questions) return;

        helpTopicTitle.textContent = topicName;
        helpTopicContent.replaceChildren();

        questions.forEach(function (item) {

            const article = document.createElement("details");
            article.className = "help-faq-item";

            const question = document.createElement("summary");
            question.textContent = item.question;

            const answer = document.createElement("p");
            answer.textContent = item.answer;

            article.append(question, answer);
            helpTopicContent.appendChild(article);

        });

        helpTopicList.classList.add("hidden");
        helpTopicDetails.classList.remove("hidden");

        helpSearchBox.classList.add("hidden");
        helpTopicsHeading.classList.add("hidden");
        helpContactCard.classList.add("hidden");

        helpTopicDetails.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });

    });

});


// RETURN TO ALL HELP TOPICS
if (backToHelpTopics) {

    backToHelpTopics.addEventListener("click", function () {

        helpTopicDetails.classList.add("hidden");
        helpTopicList.classList.remove("hidden");

        helpSearchBox.classList.remove("hidden");
        helpTopicsHeading.classList.remove("hidden");
        helpContactCard.classList.remove("hidden");

        helpTopicContent.replaceChildren();

        if (helpSearchInput) {
            helpSearchInput.value = "";
            helpTopicCards.forEach(function (card) {
                card.classList.remove("hidden");
            });
        }

    });

}
/* =========================================
   OQAVIRA CONTACT SUPPORT
========================================= */

const contactSupportBtn =
    document.getElementById("contactSupportBtn");

if (contactSupportBtn) {

    contactSupportBtn.addEventListener("click", function () {

        // in-app support inbox (needs oqavira-support.sql); email is the fallback
        if (window.OqSupport && window.OqSupport.open) { window.OqSupport.open(); return; }

        const supportEmail = "support@oqavira.com.ng";

        const subject = encodeURIComponent(
            "OQAVIRA Customer Support Request"
        );

        const body = encodeURIComponent(
            "Hello OQAVIRA Support Team,\n\n" +
            "I need assistance with:\n\n\n" +
            "My registered email:\n\n" +
            "Thank you."
        );

        window.location.href =
            `mailto:${supportEmail}?subject=${subject}&body=${body}`;

    });

}

/* =========================================
   OQAVIRA TERMS & PRIVACY NAVIGATION
========================================= */

const termsPage = document.getElementById("termsOfUsePage");
const privacyPage = document.getElementById("privacyPolicyPage");

const closeTermsBtn = document.getElementById("closeTermsPageBtn");
const closePrivacyBtn = document.getElementById("closePrivacyPageBtn");

const termsSummary = document.querySelector(
    '#profilePanel .oq-support-card summary'
);

const supportCards = document.querySelectorAll(
    '#profilePanel .oq-support-card'
);

const termsCard = document.querySelector('#profilePanel .oq-support-card[data-legal="terms"]');
const privacyCard = document.querySelector('#profilePanel .oq-support-card[data-legal="privacy"]');

function openLegalPage(page) {
    if (!page) return;

    page.classList.remove("hidden");

    if (termsPage) termsPage.classList.add("hidden");
    if (privacyPage) privacyPage.classList.add("hidden");

    page.classList.remove("hidden");
    window.scrollTo(0, 0);
}

function closeLegalPages() {
    if (termsPage) termsPage.classList.add("hidden");
    if (privacyPage) privacyPage.classList.add("hidden");
}

if (termsCard) {
    termsCard.addEventListener("click", function (event) {
        if (event.target.closest("summary")) {
            setTimeout(function () {
                openLegalPage(termsPage);
            }, 0);
        }
    });
}

if (privacyCard) {
    privacyCard.addEventListener("click", function (event) {
        if (event.target.closest("summary")) {
            setTimeout(function () {
                openLegalPage(privacyPage);
            }, 0);
        }
    });
}

if (closeTermsBtn) {
    closeTermsBtn.addEventListener("click", closeLegalPages);
}

if (closePrivacyBtn) {
    closePrivacyBtn.addEventListener("click", closeLegalPages);
}


/* =====================================================
   OQAVIRA BUSINESS
   Directory • Business profiles • Customer enquiries
   Requires the SQL in oqavira-business.sql
===================================================== */

const BUSINESS_LOGO_BUCKET = "business-logos";
const BUSINESS_LOGO_MAX_BYTES = 2 * 1024 * 1024;

const BUSINESS_CATEGORIES = [
    "Retail & Shops",
    "Food & Restaurants",
    "Fashion & Beauty",
    "Agriculture",
    "Health & Wellness",
    "Education & Training",
    "Technology",
    "Construction & Real Estate",
    "Transport & Logistics",
    "Finance & Consulting",
    "Events & Entertainment",
    "Other"
];

let availableBusinesses = [];
let activeBusiness = null;      // business open in the details card
let editingBusinessId = null;   // business being edited in the form
let myBusinessIds = [];

const businessMarketplace = getElement("businessMarketplace");


/* ---------- small helpers ---------- */

function bizEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
}

function bizSafeUrl(value) {
    try {
        const url = new URL(value);
        return (url.protocol === "http:" || url.protocol === "https:")
            ? url.href
            : null;
    } catch {
        return null;
    }
}

function bizSetMessage(id, text, isError = false) {
    const node = getElement(id);
    if (!node) return;
    node.textContent = text || "";
    node.style.color = isError ? "#d83b3b" : "#168653";
}

async function bizGetUser() {
    const { data, error } = await supabaseClient.auth.getUser();
    if (error) throw error;
    if (!data.user) throw new Error("Please sign in first.");
    return data.user;
}

function bizDirectoryParts() {
    return businessMarketplace.querySelectorAll(
        ":scope > .biz-owner-action, :scope > .biz-search, :scope > .biz-list-container"
    );
}

// Show exactly one view: "directory" | "details" | "form" | "mine"
function showBusinessView(view) {

    bizDirectoryParts().forEach(part =>
        part.classList.toggle("hidden", view !== "directory")
    );

    getElement("businessDetailsCard")
        .classList.toggle("hidden", view !== "details");

    getElement("businessFormCard")
        .classList.toggle("hidden", view !== "form");

    getElement("myBusinessPanel")
        .classList.toggle("hidden", view !== "mine");

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function bizFillCategorySelects() {

    const filter = getElement("businessCategoryFilter");
    const form = getElement("businessCategory");

    [filter, form].forEach(select => {
        if (!select || select.dataset.filled) return;

        BUSINESS_CATEGORIES.forEach(name => {
            const option = document.createElement("option");
            option.value = name;
            option.textContent = name;
            select.appendChild(option);
        });

        select.dataset.filled = "true";
    });
}


/* ---------- open / close the section ---------- */

function openBusinessSection() {

    dashboardGrid.classList.add("hidden");
    dashboardWelcome.classList.add("hidden");

    businessMarketplace.classList.remove("hidden");

    bizFillCategorySelects();
    showBusinessView("directory");

    loadBusinesses();
    if (window.OqProducts) window.OqProducts.loadFeed();
    refreshBusinessUnreadBadge();
}

addClickListener("backFromBusiness", () => {

    businessMarketplace.classList.add("hidden");

    dashboardGrid.classList.remove("hidden");
    dashboardWelcome.classList.remove("hidden");

});


/* ---------- directory ---------- */

async function loadBusinesses() {

    const list = getElement("businessList");
    if (!list) return;

    list.textContent = "Loading businesses...";

    const { data, error } = await supabaseClient
        .from("businesses")
        .select(
            "id, owner_id, name, category, description, phone, email, " +
            "website, state, city, address, opening_hours, logo_url, created_at"
        )
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(200);

    if (error) {
        console.error("Business load error:", error);
        list.textContent =
            "Unable to load businesses right now. Please try again.";
        return;
    }

    availableBusinesses = data || [];
    displayBusinesses();
}

function displayBusinesses() {

    const list = getElement("businessList");
    if (!list) return;

    list.replaceChildren();

    const text = (getElement("businessSearchInput")?.value || "")
        .trim().toLowerCase();
    const category = getElement("businessCategoryFilter")?.value || "";
    const place = (getElement("businessLocationFilter")?.value || "")
        .trim().toLowerCase();

    const matches = availableBusinesses.filter(b => {

        const matchesText =
            !text ||
            b.name?.toLowerCase().includes(text) ||
            b.description?.toLowerCase().includes(text) ||
            b.category?.toLowerCase().includes(text);

        const matchesCategory = !category || b.category === category;

        const matchesPlace =
            !place ||
            b.city?.toLowerCase().includes(place) ||
            b.state?.toLowerCase().includes(place);

        return matchesText && matchesCategory && matchesPlace;
    });

    if (!matches.length) {
        list.textContent = availableBusinesses.length
            ? "No businesses match your search."
            : "No businesses have been listed yet. Be the first!";
        return;
    }

    matches.forEach(b => {

        const card = bizEl("article", "biz-card");

        const top = bizEl("div", "biz-card-top");

        const logo = bizEl("div", "biz-logo");
        const logoUrl = bizSafeUrl(b.logo_url);
        if (logoUrl) {
            const img = document.createElement("img");
            img.src = logoUrl;
            img.alt = "";
            img.loading = "lazy";
            logo.appendChild(img);
        } else {
            logo.textContent = (b.name || "?").charAt(0).toUpperCase();
        }

        const heading = bizEl("div", "biz-card-heading");
        heading.append(
            bizEl("h4", "", b.name),
            bizEl("span", "biz-tag", b.category || "General")
        );

        top.append(logo, heading);

        const place2 = bizEl(
            "p", "biz-place",
            "📍 " + [b.city, b.state].filter(Boolean).join(", ")
        );

        const about = bizEl(
            "p", "biz-about",
            (b.description || "").length > 140
                ? b.description.slice(0, 140) + "…"
                : (b.description || "")
        );

        const view = bizEl("button", "btn btn-outline", "View Business");
        view.type = "button";
        view.addEventListener("click", () => openBusinessDetails(b));

        card.append(top, place2, about, view);
        card.appendChild(makeShareBar("business", b));
        card.appendChild(makeReportButton("business", b.id, b.owner_id));
        list.appendChild(card);
    });
}

["businessSearchInput", "businessLocationFilter"].forEach(id => {
    getElement(id)?.addEventListener("input", displayBusinesses);
});
getElement("businessCategoryFilter")
    ?.addEventListener("change", displayBusinesses);
getElement("searchBusinessBtn")
    ?.addEventListener("click", displayBusinesses);


/* ---------- details + enquiry ---------- */

async function openBusinessDetails(business) {

    activeBusiness = business;

    const content = getElement("businessDetailsContent");
    content.replaceChildren();

    const head = bizEl("div", "biz-detail-head");

    const logo = bizEl("div", "biz-logo biz-logo-large");
    const logoUrl = bizSafeUrl(business.logo_url);
    if (logoUrl) {
        const img = document.createElement("img");
        img.src = logoUrl;
        img.alt = "";
        logo.appendChild(img);
    } else {
        logo.textContent =
            (business.name || "?").charAt(0).toUpperCase();
    }

    const title = bizEl("div", "");
    title.append(
        bizEl("h3", "biz-detail-name", business.name),
        bizEl("span", "biz-tag", business.category || "General")
    );

    head.append(logo, title);
    content.appendChild(head);

    content.appendChild(bizEl("p", "biz-detail-about", business.description));

    const facts = bizEl("ul", "biz-facts");

    const addFact = (label, value, href) => {
        if (!value) return;
        const li = document.createElement("li");
        li.appendChild(bizEl("strong", "", label + ": "));
        if (href) {
            const a = document.createElement("a");
            a.href = href;
            a.textContent = value;
            a.rel = "noopener noreferrer";
            if (href.startsWith("http")) a.target = "_blank";
            li.appendChild(a);
        } else {
            li.appendChild(document.createTextNode(value));
        }
        facts.appendChild(li);
    };

    addFact(
        "Location",
        [business.address, business.city, business.state]
            .filter(Boolean).join(", ")
    );
    addFact("Hours", business.opening_hours);
    addFact(
        "Phone", business.phone,
        business.phone
            ? "tel:" + business.phone.replace(/[^\d+]/g, "")
            : null
    );
    addFact(
        "Email", business.email,
        business.email ? "mailto:" + encodeURIComponent(business.email).replace("%40", "@") : null
    );
    const site = bizSafeUrl(business.website);
    addFact("Website", site ? business.website : null, site);

    content.appendChild(facts);

    const productBox = bizEl("div", "oq-prod-box");
    content.appendChild(productBox);
    if (window.OqProducts) window.OqProducts.renderFor(business, productBox);

    // Owners cannot enquire to themselves
    let isOwner = false;
    try {
        const user = await bizGetUser();
        isOwner = user.id === business.owner_id;
    } catch { /* not signed in: form will explain on submit */ }

    getElement("businessEnquiryForm")
        .classList.toggle("hidden", isOwner);

    bizSetMessage("businessEnquiryMessage", "");
    getElement("businessEnquiryForm").reset();

    showBusinessView("details");
}

addClickListener("closeBusinessDetails", () => {
    activeBusiness = null;
    showBusinessView("directory");
});

getElement("businessEnquiryForm")
    ?.addEventListener("submit", async (event) => {

        event.preventDefault();

        const form = event.currentTarget;
        const button = form.querySelector('button[type="submit"]');

        try {

            if (!activeBusiness) throw new Error("No business selected.");

            const user = await bizGetUser();

            if (user.id === activeBusiness.owner_id) {
                throw new Error("You cannot send an enquiry to your own business.");
            }

            const message = getElement("enquiryMessage").value.trim();
            const contact = getElement("enquiryContact").value.trim();

            if (!message || !contact) {
                throw new Error("Please enter your message and contact details.");
            }

            button.disabled = true;
            button.textContent = "Sending...";
const { error } = await supabaseClient
    .from("business_enquiries")
    .insert({
        business_id: activeBusiness.id,
        sender_id: user.id,
        message,
        contact
    });
            
            if (error) throw error;

            form.reset();
            bizSetMessage(
                "businessEnquiryMessage",
                "Enquiry sent! The business will contact you."
            );

        } catch (error) {

            console.error("Enquiry error:", error);
            bizSetMessage(
                "businessEnquiryMessage",
                error.message || "Unable to send enquiry.",
                true
            );

        } finally {
            button.disabled = false;
            button.textContent = "Send Enquiry";
        }
    });


/* ---------- register / edit a business ---------- */

async function bizUserIsBusinessOwner(user) {

    const { data, error } = await supabaseClient
        .from("user_roles")
        .select("status, roles(name)")
        .eq("user_id", user.id);

    if (error) throw error;

    return (data || []).some(
        r => r.roles?.name === "business_owner" && r.status === "active"
    );
}

function openBusinessForm(business = null) {

    editingBusinessId = business ? business.id : null;

    getElement("businessFormTitle").textContent =
        business ? "Edit Your Business" : "Register Your Business";

    const form = getElement("businessForm");
    form.reset();
    bizSetMessage("businessFormMessage", "");

    if (business) {
        getElement("businessName").value = business.name || "";
        getElement("businessCategory").value = business.category || "";
        getElement("businessDescription").value = business.description || "";
        getElement("businessPhone").value = business.phone || "";
        getElement("businessEmail").value = business.email || "";
        getElement("businessWebsite").value = business.website || "";
        getElement("businessState").value = business.state || "";
        getElement("businessCity").value = business.city || "";
        getElement("businessAddress").value = business.address || "";
        getElement("businessHours").value = business.opening_hours || "";
        bizSetMessage(
            "businessFormMessage",
            "Saving changes sends this listing back for admin review.",
            false
        );
    }

    showBusinessView("form");
}

getElement("openBusinessForm")?.addEventListener("click", async () => {

    try {
        const user = await bizGetUser();

        if (!(await bizUserIsBusinessOwner(user))) {
            alert(
                "To register a business you need an approved Business Owner role.\n\n" +
                "Add the Business Owner role in My Profile, then wait for admin approval."
            );
            return;
        }

        openBusinessForm();

    } catch (error) {
        alert(error.message || "Please sign in first.");
    }
});

addClickListener("cancelBusinessForm", () => {
    editingBusinessId = null;
    showBusinessView("directory");
});

getElement("businessForm")?.addEventListener("submit", async (event) => {

    event.preventDefault();

    const button = getElement("businessFormSubmit");

    try {

        const user = await bizGetUser();

        const get = id => getElement(id).value.trim();

        const website = get("businessWebsite");
        if (website && !bizSafeUrl(website)) {
            throw new Error("Website must start with http:// or https://");
        }

        const record = {
            name: get("businessName"),
            category: getElement("businessCategory").value,
            description: get("businessDescription"),
            phone: get("businessPhone") || null,
            email: get("businessEmail") || null,
            website: website || null,
            state: get("businessState"),
            city: get("businessCity"),
            address: get("businessAddress") || null,
            opening_hours: get("businessHours") || null,
            status: "pending"
        };

        if (!record.name || !record.category || !record.description ||
            !record.state || !record.city) {
            throw new Error("Please complete all required fields.");
        }

        button.disabled = true;
        button.textContent = "Submitting...";

        // optional logo upload
        const file = getElement("businessLogo").files[0];

        if (file) {

            const types = {
                "image/png": "png",
                "image/jpeg": "jpg",
                "image/webp": "webp"
            };

            if (!types[file.type]) {
                throw new Error("Logo must be a PNG, JPG or WebP image.");
            }
            if (file.size > BUSINESS_LOGO_MAX_BYTES) {
                throw new Error("Logo must be 2 MB or smaller.");
            }

            const path = `${user.id}/${Date.now()}.${types[file.type]}`;

            const { error: uploadError } = await supabaseClient.storage
                .from(BUSINESS_LOGO_BUCKET)
                .upload(path, file, { contentType: file.type });

            if (uploadError) throw uploadError;

            record.logo_url = supabaseClient.storage
                .from(BUSINESS_LOGO_BUCKET)
                .getPublicUrl(path).data.publicUrl;
        }

        if (editingBusinessId) {

            const { error } = await supabaseClient
                .from("businesses")
                .update(record)
                .eq("id", editingBusinessId)
                .eq("owner_id", user.id);

            if (error) throw error;

        } else {

            const { error } = await supabaseClient
                .from("businesses")
                .insert({ ...record, owner_id: user.id });

            if (error) throw error;
        }

        editingBusinessId = null;

        await openMyBusinesses(
            "Submitted! An admin will review your business shortly."
        );

    } catch (error) {

        console.error("Business save error:", error);
        bizSetMessage(
            "businessFormMessage",
            error.message || "Unable to save business.",
            true
        );

    } finally {
        button.disabled = false;
        button.textContent = "Submit for Review";
    }
});


/* ---------- my businesses + enquiry inbox ---------- */

async function openMyBusinesses(notice = "") {

    showBusinessView("mine");
    bizSetMessage("myBusinessMessage", notice);

    await loadMyBusinesses();
    await loadBusinessEnquiries();
    await refreshBusinessUnreadBadge();
}

addClickListener("openMyBusinesses", async () => {
    try {
        await bizGetUser();
        await openMyBusinesses();
    } catch (error) {
        alert(error.message || "Please sign in first.");
    }
});

addClickListener("closeMyBusinesses", () => {
    showBusinessView("directory");
    loadBusinesses();
});

async function loadMyBusinesses() {

    const list = getElement("myBusinessList");
    list.textContent = "Loading your businesses...";

    try {
        const user = await bizGetUser();

        const { data, error } = await supabaseClient
            .from("businesses")
            .select("*")
            .eq("owner_id", user.id)
            .order("created_at", { ascending: false });

        if (error) throw error;

        myBusinessIds = (data || []).map(b => b.id);
        list.replaceChildren();

        if (!data.length) {
            list.textContent =
                "You have not registered a business yet.";
            return;
        }

        data.forEach(b => {

            const row = bizEl("div", "biz-mine-row");

            const info = bizEl("div", "biz-mine-info");
            info.append(
                bizEl("strong", "", b.name),
                bizEl(
                    "span",
                    "biz-status biz-status-" + b.status,
                    b.status === "approved" ? "Live"
                        : b.status === "rejected" ? "Rejected"
                        : "Awaiting review"
                )
            );

            const actions = bizEl("div", "biz-mine-actions");

            if (b.status === "approved" && window.OqProducts) {
                const prodBtn = bizEl("button", "btn btn-gold", "📦 Products");
                prodBtn.type = "button";
                prodBtn.addEventListener("click", () => window.OqProducts.manage(b));
                actions.appendChild(prodBtn);
            }

            const edit = bizEl("button", "btn btn-outline", "Edit");
            edit.type = "button";
            edit.addEventListener("click", () => openBusinessForm(b));

            const remove = bizEl("button", "btn btn-outline", "Delete");
            remove.type = "button";
            remove.addEventListener("click", async () => {

                if (!confirm(
                    "Delete \"" + b.name + "\" and all its enquiries? " +
                    "This cannot be undone."
                )) return;

                const { error: delError } = await supabaseClient
                    .from("businesses")
                    .delete()
                    .eq("id", b.id)
                    .eq("owner_id", user.id);

                if (delError) {
                    bizSetMessage("myBusinessMessage", delError.message, true);
                    return;
                }

                await openMyBusinesses("Business deleted.");
            });

            actions.append(edit, remove);
            row.append(info, actions);
            if (b.status === "rejected" && b.rejection_reason) {
                row.appendChild(bizEl("p", "biz-reject-note",
                    "Reason: " + b.rejection_reason));
            }
            list.appendChild(row);
        });

    } catch (error) {
        console.error("My businesses error:", error);
        list.textContent = "Unable to load your businesses.";
    }
}

async function loadBusinessEnquiries() {

    const list = getElement("businessEnquiriesList");
    list.textContent = "Loading enquiries...";

    if (!myBusinessIds.length) {
        list.textContent = "No enquiries yet.";
        return;
    }

    const { data, error } = await supabaseClient
        .from("business_enquiries")
       .select(
    "id, business_id, sender_id, message, contact, status, " +
    "created_at, businesses(name)"
)               
        .in("business_id", myBusinessIds)
        .order("created_at", { ascending: false })
        .limit(100);

    if (error) {
        console.error("Enquiries error:", error);
        list.textContent = "Unable to load enquiries.";
        return;
    }
    if (!data.length) {
    list.textContent = "No enquiries yet.";
    return;
}
const senderIds = [
    ...new Set(data.map(q => q.sender_id))
];

const { data: profiles, error: profileError } =
    await supabaseClient
        .from("profiles")
        .select("user_id, first_name, last_name")
        .in("user_id", senderIds);

if (profileError) {
    console.error("Sender profiles error:", profileError);
}

const senderNames = new Map(
    (profiles || []).map(profile => [
        profile.user_id,
        [profile.first_name, profile.last_name]
            .filter(Boolean)
            .join(" ")
    ])
);

    list.replaceChildren();

    if (!data.length) {
        list.textContent = "No enquiries yet.";
        return;
    }

    data.forEach(q => {

        const card = bizEl(
            "div",
            "biz-enquiry" + (q.status === "new" ? " biz-enquiry-new" : "")
        );

        card.append(
            bizEl(
    "strong",
    "",
    senderNames.get(q.sender_id) || "OQAVIRA user"
),
            bizEl(
                "small", "",
                (q.businesses?.name || "Your business") + " • " +
                new Date(q.created_at).toLocaleString()
            ),
            bizEl("p", "", q.message),
            bizEl("p", "biz-enquiry-contact", "Reply to: " + q.contact)
        );

        const actions = bizEl("div", "biz-mine-actions");

        const setStatus = async (status) => {
            const { error: updError } = await supabaseClient
                .from("business_enquiries")
                .update({ status })
                .eq("id", q.id);

            if (updError) {
                bizSetMessage("myBusinessMessage", updError.message, true);
                return;
            }
            await loadBusinessEnquiries();
            await refreshBusinessUnreadBadge();
        };

        if (q.status === "new") {
            const read = bizEl("button", "btn btn-outline", "Mark as read");
            read.type = "button";
            read.addEventListener("click", () => setStatus("read"));
            actions.appendChild(read);
        }

        if (q.status !== "replied") {
            const replied = bizEl("button", "btn btn-outline", "Mark as replied");
            replied.type = "button";
            replied.addEventListener("click", () => setStatus("replied"));
            actions.appendChild(replied);
        } else {
            actions.appendChild(bizEl("span", "biz-status biz-status-approved", "Replied"));
        }

        card.appendChild(actions);
        list.appendChild(card);
    });
}

async function refreshBusinessUnreadBadge() {

    const badge = getElement("bizUnreadBadge");
    if (!badge) return;

    try {
        const user = await bizGetUser();

        const { data: mine, error } = await supabaseClient
            .from("businesses")
            .select("id")
            .eq("owner_id", user.id);

        if (error) throw error;

        myBusinessIds = (mine || []).map(b => b.id);

        if (!myBusinessIds.length) {
            badge.classList.add("hidden");
            return;
        }

        const { count, error: countError } = await supabaseClient
            .from("business_enquiries")
            .select("id", { count: "exact", head: true })
            .in("business_id", myBusinessIds)
            .eq("status", "new");

        if (countError) throw countError;

        badge.textContent = String(count || 0);
        badge.classList.toggle("hidden", !count);

    } catch {
        badge.classList.add("hidden");
    }
}


/* ---------- admin: approve or reject businesses ---------- */

async function loadPendingBusinesses() {

    const list = getElement("pendingBusinessesList");
    const count = getElement("pendingBusinessCount");

    if (!list) return;

    list.textContent = "Loading pending businesses...";

    const { data, error } = await supabaseClient
        .from("businesses")
        .select("id, name, category, description, city, state, phone, email, created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Pending businesses error:", error);
        list.textContent = "Unable to load pending businesses.";
        return;
    }

    count.textContent = `${data.length} Pending`;
    list.replaceChildren();

    if (!data.length) {
        list.textContent = "No pending business profiles.";
        return;
    }

    data.forEach(b => {

        const card = bizEl("div", "pending-service-card");

        const approve = bizEl("button", "btn btn-gold", "Approve");
        approve.type = "button";
        approve.addEventListener("click", () =>
            updateBusinessStatus(b.id, "approved")
        );

        const reject = bizEl("button", "btn btn-outline", "Reject");
        reject.type = "button";
        reject.addEventListener("click", async () => {
            const why = await askRejectionReason();
            if (why === null) return;
            await updateBusinessStatus(b.id, "rejected");
            await saveRejectionReason("business", b.id, why);
        });

        card.append(
            bizEl("h3", "", b.name),
            bizEl("p", "", b.description),
            bizEl(
                "p", "",
                `${b.category || "General"} • ${[b.city, b.state].filter(Boolean).join(", ")}`
            ),
            bizEl(
                "p", "",
                "Contact: " + ([b.phone, b.email].filter(Boolean).join(" • ") || "none given")
            ),
            approve,
            reject
        );

        list.appendChild(card);
    });
}
async function updateBusinessStatus(businessId, status) {

    showAdminMessage("Updating business status...");

    const { error } = await supabaseClient.rpc(
        "review_business",
        {
            p_business_id: businessId,
            p_status: status
        }
    );

    if (error) {
        console.error("Business approval error:", error);
        showAdminMessage(error.message, true);
        return;
    }

    showAdminMessage(
        status === "approved"
            ? "Business approved successfully."
            : "Business rejected."
    );

    await loadPendingBusinesses();
}


/* =========================================================
   OQAVIRA ADMIN CENTRE UPGRADE
   Reports queue, Audit log, live overview, report buttons.
   Uses ONLY database functions that already exist:
   admin_list_reports, admin_resolve_report, admin_list_audit,
   review_business, get_public_profiles.
   ========================================================= */

/* ---------- small helpers ---------- */
function admEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined && text !== null) el.textContent = text;
    return el;
}

function admWhen(iso) {
    try {
        return new Date(iso).toLocaleString("en-NG", {
            day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
        });
    } catch (e) { return ""; }
}

/* name lookup (cached). Falls back to a short id if the profile cannot be read */
const admNameCache = {};
async function admName(userId) {
    if (!userId) return "Unknown";
    if (admNameCache[userId]) return admNameCache[userId];

    let name = "User ..." + String(userId).slice(-4);
    try {
        const { data } = await supabaseClient.rpc("get_public_profiles", { p_user_id: userId });
        const row = Array.isArray(data) ? data[0] : data;
        if (row) {
            const full = [row.first_name, row.last_name].filter(Boolean).join(" ");
            name = row.display_name || full || row.username || name;
        }
    } catch (e) { /* keep fallback */ }

    admNameCache[userId] = name;
    return name;
}

/* ---------- reason dialog (replaces prompt()) ----------
   const reason = await askAdminReason({ title, message, confirmText,
        danger, quick:[...], required });   -> string, or null if cancelled */
function askAdminReason(opts) {
    opts = opts || {};
    return new Promise(resolve => {
        const overlay = admEl("div", "adm-overlay");
        const box = admEl("div", "adm-dialog");
        box.setAttribute("role", "dialog");
        box.setAttribute("aria-modal", "true");

        const input = admEl("textarea", "adm-input");
        input.rows = 3;
        input.maxLength = 500;
        input.placeholder = opts.placeholder || "Write the reason...";

        const err = admEl("p", "adm-error");
        const ok = admEl("button", opts.danger ? "btn btn-danger" : "btn btn-gold",
            opts.confirmText || "Confirm");
        ok.type = "button";
        const cancel = admEl("button", "btn btn-outline", "Cancel");
        cancel.type = "button";

        const done = value => { overlay.remove(); resolve(value); };

        box.appendChild(admEl("h3", "", opts.title || "Reason"));
        if (opts.message) box.appendChild(admEl("p", "adm-note", opts.message));

        if (opts.quick && opts.quick.length) {
            const chips = admEl("div", "adm-chips");
            opts.quick.forEach(q => {
                const chip = admEl("button", "adm-chip", q);
                chip.type = "button";
                chip.addEventListener("click", () => { input.value = q; input.focus(); });
                chips.appendChild(chip);
            });
            box.appendChild(chips);
        }

        const actions = admEl("div", "adm-actions");
        actions.append(cancel, ok);
        box.append(input, err, actions);
        overlay.appendChild(box);
        document.body.appendChild(overlay);
        input.focus();

        cancel.addEventListener("click", () => done(null));
        overlay.addEventListener("click", e => { if (e.target === overlay) done(null); });
        ok.addEventListener("click", () => {
            const value = input.value.trim();
            if (opts.required !== false && value.length < 3) {
                err.textContent = "Please write a short reason (at least 3 letters).";
                return;
            }
            done(value);
        });
    });
}

/* ---------- REPORTS QUEUE ---------- */
let admReportFilter = "open";

async function admLabelFor(report) {
    const t = report.content_type;
    const id = report.content_id;
    try {
        if (t === "user") return await admName(report.reported_user_id);
        if (!id) return "(no item attached)";

        const lookup = {
            post:     ["posts", "content"],
            comment:  ["post_comments", "content"],
            service:  ["services", "title"],
            job:      ["job_listings", "title"],
            business: ["businesses", "name"]
        }[t];
        if (!lookup) return "Reported " + t;

        const { data } = await supabaseClient
            .from(lookup[0]).select(lookup[1]).eq("id", id).maybeSingle();
        if (!data) return "(already removed)";
        const text = String(data[lookup[1]] || "");
        return text.length > 120 ? text.slice(0, 120) + "..." : text;
    } catch (e) {
        return "Reported " + t;
    }
}

/* remove the item with the admin rights that already exist, then close the report */
async function admRemoveReportedItem(report, reason) {
    const t = report.content_type;
    const id = report.content_id;

    /* preferred: the database function (SQL stage B) removes anything, incl. posts */
    const viaDb = await supabaseClient.rpc("admin_remove_reported_content", {
        p_report_id: report.report_id, p_reason: reason
    });
    if (!viaDb.error) return;
    if (!admFunctionMissing(viaDb.error)) throw viaDb.error;

    /* fallback while stage B has not been run: services, jobs, businesses only */

    if (t === "service") {
        const { data, error } = await supabaseClient
            .from("services").update({ is_active: false }).eq("id", id).select("id");
        if (error) throw error;
        if (!data || !data.length) throw new Error("The service could not be updated.");
    } else if (t === "job") {
        const { data, error } = await supabaseClient
            .from("job_listings").update({ status: "rejected" }).eq("id", id).select("id");
        if (error) throw error;
        if (!data || !data.length) throw new Error("The job could not be updated.");
    } else if (t === "business") {
        const { error } = await supabaseClient.rpc("review_business", {
            p_business_id: id, p_status: "rejected"
        });
        if (error) throw error;
    } else {
        throw new Error("Removing posts and comments needs SQL stage B to be run first.");
    }

    const { error: resolveError } = await supabaseClient.rpc("admin_resolve_report", {
        p_report_id: report.report_id, p_status: "removed", p_reason: reason
    });
    if (resolveError) throw resolveError;
}

async function loadAdminReports() {
    const list = document.getElementById("adminReportsList");
    const count = document.getElementById("adminReportCount");
    if (!list) return;

    list.textContent = "Loading reports...";

    const { data, error } = await supabaseClient.rpc("admin_list_reports", {
        p_status: admReportFilter
    });

    if (error) {
        console.error("Reports error:", error);
        list.textContent = error.message || "Unable to load reports.";
        return;
    }

    const rows = data || [];
    if (count && admReportFilter === "open") count.textContent = rows.length + " Open";
    const navCount = document.getElementById("adminReportsNavCount");
    if (navCount && admReportFilter === "open") {
        navCount.textContent = rows.length;
        navCount.classList.toggle("hidden", rows.length === 0);
    }

    list.replaceChildren();
    if (!rows.length) {
        list.textContent = "No reports here. All clear.";
        return;
    }

    for (const r of rows) {
        const card = admEl("div", "adm-card");

        const head = admEl("div", "adm-card-head");
        head.append(
            admEl("span", "adm-pill", r.content_type),
            admEl("span", "adm-pill adm-pill-warn", String(r.reason || "").replace(/_/g, " "))
        );

        const title = admEl("h4", "", "Loading...");
        const meta = admEl("p", "adm-note", "Loading...");
        card.append(head, title, meta);
        if (r.description) card.appendChild(admEl("p", "", "“" + r.description + "”"));
        if (r.content_type !== "user" && r.reported_user_id) {
            const owner = admEl("p", "adm-note", "Posted by ...");
            card.appendChild(owner);
            admName(r.reported_user_id).then(n => { owner.textContent = "Posted by " + n; });
        }
        list.appendChild(card);

        admLabelFor(r).then(label => { title.textContent = label; });
        admName(r.reporter_id).then(name => {
            meta.textContent = "Reported by " + name + " - " + admWhen(r.created_at);
        });

        if (r.report_status !== "open") {
            if (r.resolution_note) {
                card.appendChild(admEl("p", "adm-note", "Admin note: " + r.resolution_note));
            }
            continue;
        }

        const dismiss = admEl("button", "btn btn-outline", "Dismiss");
        dismiss.type = "button";
        dismiss.addEventListener("click", async () => {
            const note = await askAdminReason({
                title: "Dismiss this report?", confirmText: "Dismiss",
                placeholder: "Why is it not a problem?",
                quick: ["No rule broken", "Not enough evidence", "Duplicate report"]
            });
            if (note === null) return;
            dismiss.disabled = true;
            const { error: e } = await supabaseClient.rpc("admin_resolve_report", {
                p_report_id: r.report_id, p_status: "dismissed", p_reason: note
            });
            if (e) { showAdminMessage(e.message, true); dismiss.disabled = false; return; }
            showAdminMessage("Report dismissed.");
            loadAdminExtras();
        });
        card.appendChild(dismiss);

        const removable = ["service", "job", "business", "post", "comment"].includes(r.content_type);
        if (removable) {
            const remove = admEl("button", "btn btn-danger", "Remove content");
            remove.type = "button";
            remove.addEventListener("click", async () => {
                const note = await askAdminReason({
                    title: "Remove this content?",
                    message: "It will be taken off OQAVIRA. This is saved in the audit log.",
                    confirmText: "Remove", danger: true,
                    quick: ["Spam", "Scam or fraud", "Inappropriate", "Fake listing"]
                });
                if (note === null) return;
                remove.disabled = true;
                try {
                    await admRemoveReportedItem(r, note);
                    showAdminMessage("Content removed.");
                    loadAdminExtras();
                } catch (e) {
                    console.error(e);
                    showAdminMessage(e.message || "Unable to remove content.", true);
                    remove.disabled = false;
                }
            });
            card.appendChild(remove);
        } else if (r.content_type === "user") {
            card.appendChild(admEl("p", "adm-note",
                "To act on this person, suspend them from User Management."));
        } else {
            card.appendChild(admEl("p", "adm-note",
                "This kind of report can only be dismissed."));
        }
    }
}

document.querySelectorAll("[data-report-filter]").forEach(chip => {
    chip.addEventListener("click", () => {
        admReportFilter = chip.dataset.reportFilter;
        document.querySelectorAll("[data-report-filter]")
            .forEach(c => c.classList.toggle("active", c === chip));
        loadAdminReports();
    });
});

/* ---------- AUDIT LOG ---------- */
const ADM_ACTION_LABELS = {
    account_suspended: "suspended",
    account_active: "restored",
    report_removed: "removed reported content",
    report_dismissed: "dismissed a report",
    service_rejected: "gave a rejection reason for a service",
    job_rejected: "gave a rejection reason for a job",
    business_rejected: "gave a rejection reason for a business",
    admin_promoted: "made an admin:",
    admin_demoted: "removed admin access from"
};

async function loadAdminAudit() {
    const list = document.getElementById("adminAuditList");
    if (!list) return;

    const { data, error } = await supabaseClient.rpc("admin_list_audit");
    if (error) {
        console.error("Audit error:", error);
        list.textContent = error.message || "Unable to load the audit log.";
        return;
    }

    list.replaceChildren();
    if (!data || !data.length) {
        list.textContent = "No admin activity yet.";
        return;
    }

    for (const a of data) {
        const row = admEl("div", "adm-audit-row");
        const who = admEl("strong", "", "Admin");
        const what = admEl("span", "", "");
        const when = admEl("small", "", admWhen(a.created_at));
        row.append(who, what, when);
        list.appendChild(row);

        const label = ADM_ACTION_LABELS[a.action] || String(a.action || "").replace(/_/g, " ");
        const reason = a.reason ? " - " + a.reason : "";
        what.textContent = " " + label + reason;

        admName(a.admin_id).then(n => { who.textContent = n; });
        if (a.target_user_id) {
            admName(a.target_user_id).then(n => {
                what.textContent = " " + label + " " + n + reason;
            });
        }
    }
}

/* ---------- LIVE OVERVIEW COUNTS ---------- */
async function loadAdminOverviewCounts() {

    async function headCount(table, column, value) {
        const { count, error } = await supabaseClient
            .from(table).select("id", { count: "exact", head: true }).eq(column, value);
        if (error) throw error;
        return count || 0;
    }

    const jobs = [
        ["ovJobs",      () => headCount("job_listings", "status", "pending")],
        ["ovBusinesses",() => headCount("businesses", "status", "pending")],
        ["ovRoles",     async () => {
            const { data, error } = await supabaseClient.rpc("admin_list_pending_role_requests");
            if (error) throw error; return (data || []).length; }],
        ["ovProviders", async () => {
            const { data, error } = await supabaseClient.rpc("admin_list_pending_provider_applications");
            if (error) throw error; return (data || []).length; }],
        ["ovReports",   async () => {
            const { data, error } = await supabaseClient.rpc("admin_list_reports", { p_status: "open" });
            if (error) throw error; return (data || []).length; }],
        ["ovSuspended", async () => {
            const { data, error } = await supabaseClient.rpc("admin_list_suspended_accounts");
            if (error) throw error; return (data || []).length; }]
    ];

    await Promise.all(jobs.map(async ([id, fn]) => {
        const el = document.getElementById(id);
        if (!el) return;
        try { el.textContent = String(await fn()); }
        catch (e) { el.textContent = "-"; }
    }));
}

/* tap a card on the overview to open that section */
document.querySelectorAll("[data-admin-view]").forEach(card => {
    card.addEventListener("click", () => {
        const link = document.querySelector(
            '#adminDashboard .admin-nav-link[href="#' + card.dataset.adminView + '"]');
        if (link) link.click();
    });
});

/* global search box: opens User Management and searches */
document.getElementById("adminGlobalSearch")?.addEventListener("keydown", event => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const term = event.target.value.trim();
    if (!term) return;
    const link = document.querySelector('#adminDashboard .admin-nav-link[href="#adminUsers"]');
    if (link) link.click();
    if (adminUserSearch) adminUserSearch.value = term;
    searchAdminUsers();
});

async function loadAdminExtras() {
    await Promise.all([loadAdminReports(), loadAdminAudit(), loadAdminOverviewCounts()]);
    await applySuperAdminMode();
}

/* ---------- TOAST (admin messages are now visible in every section) ---------- */
function admToast(message, isError) {
    document.querySelectorAll(".adm-toast").forEach(t => t.remove());
    const toast = admEl("div", "adm-toast" + (isError ? " adm-toast-error" : ""), message);
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3800);
}

/* ---------- REPORT BUTTON FOR USERS ----------
   card.appendChild(makeReportButton("post", post.id, post.user_id));
   types: post | comment | service | job | business | user

   The user picks a reason from a list (and may add details).
   The report is saved in platform_reports and appears in the
   admin Command Centre > Reports queue with the reason shown.   */

const REPORT_REASONS = [
    { value: "spam",          label: "Spam",                  hint: "Adverts, repeated or irrelevant content" },
    { value: "scam or fraud", label: "Scam or fraud",         hint: "Asks for money unfairly or looks like a trick" },
    { value: "fake listing",  label: "Fake listing",          hint: "Not real, wrong details or already taken" },
    { value: "inappropriate", label: "Inappropriate content", hint: "Offensive, adult or unsafe material" },
    { value: "harassment",    label: "Harassment or abuse",   hint: "Threats, insults or bullying" },
    { value: "other",         label: "Something else",        hint: "Tell us what is wrong" }
];

const REPORT_TYPE_NAMES = {
    post: "post", comment: "comment", service: "service",
    job: "job", business: "business", user: "user"
};

/* shows the reason picker; resolves { reason, details } or null if cancelled */
function askReportReason(type) {
    return new Promise(resolve => {

        const overlay = admEl("div", "adm-overlay");
        const box = admEl("div", "adm-dialog oq-report-dialog");
        box.setAttribute("role", "dialog");
        box.setAttribute("aria-modal", "true");
        box.setAttribute("aria-label", "Report");

        box.appendChild(admEl("h3", "", "Report this " + (REPORT_TYPE_NAMES[type] || "item")));
        box.appendChild(admEl("p", "adm-note",
            "Choose what is wrong. Our admin team will review it."));

        const group = admEl("div", "oq-report-options");
        let picked = "";

        REPORT_REASONS.forEach(item => {
            const label = admEl("label", "oq-report-option");
            const radio = document.createElement("input");
            radio.type = "radio";
            radio.name = "oqReportReason";
            radio.value = item.value;

            const text = admEl("span", "oq-report-text");
            text.append(
                admEl("strong", "", item.label),
                admEl("small", "", item.hint)
            );

            radio.addEventListener("change", () => {
                picked = item.value;
                err.textContent = "";
                group.querySelectorAll(".oq-report-option").forEach(o =>
                    o.classList.toggle("selected", o === label));
            });

            label.append(radio, text);
            group.appendChild(label);
        });

        const details = admEl("textarea", "adm-input");
        details.rows = 3;
        details.maxLength = 500;
        details.placeholder = "Add more details (optional)";

        const err = admEl("p", "adm-error");

        const send = admEl("button", "btn btn-gold", "Send report");
        send.type = "button";
        const cancel = admEl("button", "btn btn-outline", "Cancel");
        cancel.type = "button";

        const actions = admEl("div", "adm-actions");
        actions.append(cancel, send);

        box.append(group, details, err, actions);
        overlay.appendChild(box);
        document.body.appendChild(overlay);

        const done = value => { overlay.remove(); resolve(value); };

        cancel.addEventListener("click", () => done(null));
        overlay.addEventListener("click", e => { if (e.target === overlay) done(null); });
        send.addEventListener("click", () => {
            if (!picked) {
                err.textContent = "Please choose a reason.";
                return;
            }
            if (picked === "other" && details.value.trim().length < 3) {
                err.textContent = "Please tell us what is wrong.";
                return;
            }
            done({ reason: picked, details: details.value.trim() });
        });
    });
}

/* saves the report; tolerates a database without a description column */
async function saveReportRow(row, details) {

    const withDetails = details ? Object.assign({}, row, { description: details }) : row;

    let result = await supabaseClient.from("platform_reports").insert(withDetails);

    if (result.error && details &&
        /description|PGRST204|42703/i.test(
            String(result.error.code) + " " + String(result.error.message))) {
        result = await supabaseClient.from("platform_reports").insert(row);
    }

    /* some databases store reasons with underscores: retry once in that style */
    if (result.error && result.error.code === "23514" &&
        /reason/i.test(String(result.error.message))) {
        const alt = Object.assign({}, withDetails, {
            reason: row.reason.replace(/ /g, "_")
        });
        result = await supabaseClient.from("platform_reports").insert(alt);
    }

    return result;
}

function makeReportButton(type, id, ownerId) {
    const btn = admEl("button", "adm-report-btn", "Report");
    btn.type = "button";
    btn.addEventListener("click", async event => {
        event.stopPropagation();

        if (btn.disabled) return;

        const { data: sess } = await supabaseClient.auth.getUser();
        const me = sess && sess.user;
        if (!me) { admToast("Please sign in to report.", true); return; }

        if (ownerId && ownerId === me.id) {
            admToast("This is your own " + (REPORT_TYPE_NAMES[type] || "item") + ".", true);
            return;
        }

        const answer = await askReportReason(type);
        if (!answer) return;

        const row = { reporter_id: me.id, content_type: type, reason: answer.reason, status: "open" };
        if (type === "user") {
            row.reported_user_id = id;
        } else {
            row.content_id = id;
            if (ownerId) row.reported_user_id = ownerId;
        }

        btn.disabled = true;
        btn.textContent = "Sending...";

        const { error } = await saveReportRow(row, answer.details);

        if (error) {
            console.error("Report error:", error);

            if (error.code === "23505") {
                btn.textContent = "Reported";
                admToast("You have already reported this.");
                return;
            }

            btn.disabled = false;
            btn.textContent = "Report";
            admToast(
                error.code === "23514"
                    ? "Reporting this kind of item is not switched on yet."
                    : "Could not send the report. Please try again.",
                true
            );
            return;
        }

        btn.textContent = "Reported";
        admToast("Thank you. Your report was sent to the OQAVIRA team.");
    });
    return btn;
}


/* ---------- REJECTION REASONS (needs SQL stage B; harmless without it) ---------- */
function askRejectionReason() {
    return askAdminReason({
        title: "Why is it being rejected?",
        message: "The owner will see this so they can fix it and resubmit.",
        confirmText: "Reject",
        danger: true,
        quick: ["Missing details", "Unclear photos", "Looks like a duplicate", "Not allowed on OQAVIRA"]
    });
}

async function saveRejectionReason(type, id, reason) {
    const { error } = await supabaseClient.rpc("admin_set_rejection_reason", {
        p_type: type, p_id: id, p_reason: reason
    });
    if (error && !admFunctionMissing(error)) {
        console.error("Rejection reason error:", error);
        showAdminMessage(error.message || "The reason could not be saved.", true);
    }
}

/* true when a database function has not been created yet (SQL stage not run) */
function admFunctionMissing(error) {
    const text = String((error && (error.code || "")) + " " + (error && error.message || ""));
    return /PGRST202|42883|Could not find the function|does not exist/i.test(text);
}

/* ---------- SUPER ADMIN (needs SQL stage C; invisible without it) ---------- */
let isSuperAdminUser = false;

async function applySuperAdminMode() {
    isSuperAdminUser = false;
    try {
        const { data, error } = await supabaseClient.rpc("is_super_admin");
        if (!error && data === true) isSuperAdminUser = true;
    } catch (e) { /* regular admin */ }

    document.querySelectorAll("#adminDashboard .adm-super-only, #superAdminBadge")
        .forEach(el => el.classList.toggle("hidden", !isSuperAdminUser));

    if (isSuperAdminUser) await loadAdminTeam();
}

async function loadAdminTeam() {
    const list = document.getElementById("superAdminTeamList");
    const count = document.getElementById("superAdminTeamCount");
    if (!list) return;

    const { data, error } = await supabaseClient.rpc("admin_list_team");
    if (error) { list.textContent = error.message; return; }

    const rows = data || [];
    if (count) count.textContent = rows.length + " Admins";
    list.replaceChildren();

    rows.forEach(a => {
        const isSuper = (a.roles || []).includes("super_admin");
        const card = admEl("div", "adm-card");
        const head = admEl("div", "adm-card-head");
        head.appendChild(admEl("span", isSuper ? "adm-pill adm-pill-gold" : "adm-pill",
            isSuper ? "Super admin" : "Admin"));
        card.append(
            head,
            admEl("h4", "", a.full_name || a.email || "Unnamed"),
            admEl("p", "adm-note", a.email || ""),
            admEl("p", "adm-note",
                "Last sign-in: " + (a.last_sign_in_at ? admWhen(a.last_sign_in_at) : "never") +
                " - " + a.actions_7d + " actions this week")
        );
        if (!isSuper) {
            const demote = admEl("button", "btn btn-danger", "Remove admin access");
            demote.type = "button";
            demote.addEventListener("click", () =>
                changeAdminRole(a.user_id, false, a.full_name || a.email || "this person"));
            card.appendChild(demote);
        }
        list.appendChild(card);
    });
}

async function changeAdminRole(userId, makeAdmin, label) {
    const reason = await askAdminReason({
        title: makeAdmin ? "Make " + label + " an admin?" : "Remove admin access?",
        message: makeAdmin
            ? "They will be able to review users, reports and approvals."
            : label + " will lose all admin access immediately.",
        confirmText: makeAdmin ? "Make admin" : "Remove access",
        danger: !makeAdmin,
        placeholder: "Reason (saved in the audit log)"
    });
    if (reason === null) return false;

    const { error } = await supabaseClient.rpc("admin_set_admin_role", {
        p_user_id: userId, p_make_admin: makeAdmin, p_reason: reason
    });
    if (error) { showAdminMessage(error.message, true); return false; }

    showAdminMessage(makeAdmin ? "Admin added." : "Admin access removed.");
    await loadAdminTeam();
    loadAdminAudit();
    return true;
}

async function superAdminSearchUsers() {
    const box = document.getElementById("superAdminResults");
    const input = document.getElementById("superAdminSearch");
    if (!box || !input) return;

    const term = input.value.trim();
    if (term.length < 2) { box.textContent = "Type at least 2 letters."; return; }
    box.textContent = "Searching...";

    const { data, error } = await supabaseClient.rpc("admin_search_users", { p_search: term });
    if (error) { box.textContent = error.message; return; }

    box.replaceChildren();
    const rows = (data || []).filter(u => !(u.assigned_roles || []).includes("admin"));
    if (!rows.length) { box.textContent = "No matching non-admin users."; return; }

    rows.forEach(u => {
        const name = [u.first_name, u.last_name].filter(Boolean).join(" ") || u.username || "Unnamed";
        const card = admEl("div", "adm-card");
        card.append(admEl("h4", "", name), admEl("p", "adm-note", u.username ? "@" + u.username : ""));
        const btn = admEl("button", "btn btn-gold", "Make admin");
        btn.type = "button";
        btn.addEventListener("click", async () => {
            if (await changeAdminRole(u.user_id, true, name)) box.replaceChildren();
        });
        card.appendChild(btn);
        box.appendChild(card);
    });
}

document.getElementById("superAdminSearchBtn")
    ?.addEventListener("click", superAdminSearchUsers);
document.getElementById("superAdminSearch")
    ?.addEventListener("keydown", e => {
        if (e.key === "Enter") { e.preventDefault(); superAdminSearchUsers(); }
    });


/* =====================================
   OQAVIRA THREE-WORD CLOUD RESTORE
===================================== */

window.oqaviraRecoveryRestorePositions = [];

window.oqaviraLoadRecoveryQuestions = async function () {

    const questions = document.getElementById("restoreRecoveryQuestions");
    const status = document.getElementById("restoreRecoveryStatus");

    if (!questions) return;

    questions.textContent = "Loading recovery questions...";

    try {

        const { data, error } =
            await supabaseClient.functions.invoke(
                "recovery-security",
                {
                    body: {
                        action: "get_positions"
                    }
                }
            );

        if (error) throw error;

        const positions = data?.word_positions;

        if (
            !Array.isArray(positions) ||
            positions.length !== 3 ||
            positions.some(p =>
                !Number.isInteger(p) || p < 0 || p > 23
            ) ||
            new Set(positions).size !== 3
        ) {
            throw new Error("Invalid recovery questions received.");
        }

        window.oqaviraRecoveryRestorePositions = positions;

        questions.replaceChildren();

        positions.forEach(position => {

            const label = document.createElement("label");
            label.textContent = "Word " + (position + 1);

            const input = document.createElement("input");
            input.type = "text";
            input.autocomplete = "off";
            input.spellcheck = false;
            input.dataset.recoveryPosition = String(position);
            input.placeholder = "Enter recovery word " + (position + 1);
            input.required = true;

            label.appendChild(input);
            questions.appendChild(label);

        });

        if (status) status.textContent = "";

    } catch (error) {

        console.error("Recovery questions failed:", error);

        questions.textContent =
            error.message || "Could not load recovery questions.";

    }
};


window.oqaviraRestoreEncryptedRecoveryBackup =
async function (answers) {

    let db;

    try {

        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
            throw new Error("Please log in first.");
        }

        if (
            !Array.isArray(answers) ||
            answers.length !== 3 ||
            answers.some(word => !word.trim())
        ) {
            throw new Error("Enter all three requested recovery words.");
        }

        // STEP 1: Verify the three recovery words.
        const { data: verifyData, error: verifyError } =
            await supabaseClient.functions.invoke(
                "recovery-security",
                {
                    body: {
                        action: "verify_positions",
                        word_answers: answers.map(word =>
                            word.trim().normalize("NFKD").toLowerCase()
                        )
                    }
                }
            );

        if (verifyError) throw verifyError;

        if (
            !verifyData ||
            verifyData.status !== "success" ||
            verifyData.verified !== true ||
            !verifyData.recovery_token
        ) {
            throw new Error(
                verifyData?.message || "Recovery verification failed."
            );
        }

        // STEP 2: Exchange the verified token exactly once.
        const { data: keyData, error: keyError } =
            await supabaseClient.functions.invoke(
                "recovery-security",
                {
                    body: {
                        action: "restore_wrapped_key",
                        recovery_token: verifyData.recovery_token
                    }
                }
            );

        if (keyError) throw keyError;

        if (
            !keyData ||
            keyData.status !== "success" ||
            !keyData.recovery_key_base64 ||
            !keyData.key_salt_base64
        ) {
            throw new Error("The recovery key could not be retrieved.");
        }

        // STEP 3: Import the recovered encryption key.
        const rawKey = oqaviraFromBase64(
            keyData.recovery_key_base64
        );

        const salt = oqaviraFromBase64(
            keyData.key_salt_base64
        );

        if (rawKey.length !== 32 || salt.length !== 16) {
            throw new Error("Invalid recovered encryption key.");
        }

        const backupKey = await crypto.subtle.importKey(
            "raw",
            rawKey,
            { name: "AES-GCM" },
            false,
            ["encrypt", "decrypt"]
        );

        // STEP 4: Retrieve the existing encrypted cloud backup.
        const { data: backupRow, error: backupError } =
            await supabaseClient
                .from("user_encrypted_backups")
                .select("encrypted_payload, backup_version")
                .eq("user_id", user.id)
                .maybeSingle();

        if (backupError) throw backupError;

        if (!backupRow) {
            throw new Error("No cloud recovery backup was found.");
        }

        if (Number(backupRow.backup_version) !== 1) {
            throw new Error("Unsupported backup version.");
        }

        const payload =
            typeof backupRow.encrypted_payload === "string"
                ? JSON.parse(backupRow.encrypted_payload)
                : backupRow.encrypted_payload;

        if (
            !payload ||
            payload.version !== 1 ||
            !payload.iv ||
            !payload.ciphertext
        ) {
            throw new Error("The cloud backup is incomplete.");
        }

        // STEP 5: Decrypt the existing backup.
        const aad = new TextEncoder().encode(
            "OQAVIRA-LOCAL-BACKUP-V1|" + user.id
        );

        const decrypted = await crypto.subtle.decrypt(
            {
                name: "AES-GCM",
                iv: oqaviraFromBase64(payload.iv),
                additionalData: aad
            },
            backupKey,
            oqaviraFromBase64(payload.ciphertext)
        );

        const backupData = JSON.parse(
            new TextDecoder().decode(decrypted)
        );

        // STEP 6: Confirm the backup belongs to this user.
        if (
            backupData.version !== 1 ||
            backupData.userId !== user.id ||
            !backupData.conversations ||
            typeof backupData.conversations !== "object" ||
            Array.isArray(backupData.conversations)
        ) {
            throw new Error("Recovered backup account verification failed.");
        }

        // STEP 7: Open secure IndexedDB storage.
        db = await new Promise((resolve, reject) => {

            const request = indexedDB.open(
                "OQAVIRA_SECURE_KEYS",
                1
            );

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);

            request.onupgradeneeded = () => {

                const database = request.result;

                if (!database.objectStoreNames.contains("identities")) {
                    database.createObjectStore("identities");
                }

            };
        });

        if (!db.objectStoreNames.contains("identities")) {
            throw new Error("OQAVIRA secure storage is unavailable.");
        }

        const recordKey = "recovery-backup:" + user.id;

        // Never overwrite an existing local recovery record.
        const existing = await new Promise((resolve, reject) => {

            const request = db
                .transaction("identities", "readonly")
                .objectStore("identities")
                .get(recordKey);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);

        });

        if (existing) {
            throw new Error(
                "A recovery backup already exists on this device. Nothing was changed."
            );
        }

        // STEP 8: Restore the original local record structure.
        const restoredRecord = {
            userId: user.id,
            key: backupKey,
            salt: salt,
            version: 1,
            createdAt: new Date().toISOString(),
            localBackup: {
                iv: payload.iv,
                ciphertext: payload.ciphertext,
                version: 1,
                updatedAt: payload.encryptedAt ||
                    new Date().toISOString()
            }
        };

        await new Promise((resolve, reject) => {

            const transaction = db.transaction(
                "identities",
                "readwrite"
            );

            transaction.objectStore("identities").put(
                restoredRecord,
                recordKey
            );

            transaction.oncomplete = resolve;
            transaction.onerror = () => reject(transaction.error);
            transaction.onabort = () => reject(transaction.error);

        });

        return {
            success: true,
            conversationCount:
                Object.keys(backupData.conversations).length
        };

    } catch (error) {

        console.error("OQAVIRA recovery failed:", error);
        throw error;

    } finally {

        if (db) db.close();

    }
};


/* =====================================
   THREE-WORD RESTORE BUTTON
===================================== */

const restoreRecoveryBtn =
    document.getElementById("restoreRecoveryBtn");

const restoreRecoveryStatus =
    document.getElementById("restoreRecoveryStatus");

if (restoreRecoveryBtn) {

    restoreRecoveryBtn.addEventListener("click", async function () {

        const questions =
            document.getElementById("restoreRecoveryQuestions");

        const positions =
            window.oqaviraRecoveryRestorePositions;

        const inputs = questions
            ? Array.from(questions.querySelectorAll("input"))
            : [];

        if (!positions || positions.length !== 3 || inputs.length !== 3) {
            restoreRecoveryStatus.textContent =
                "Recovery questions are not ready. Please reload them.";
            return;
        }

        const answers = inputs.map(input => input.value.trim());

        if (answers.some(word => !word)) {
            restoreRecoveryStatus.textContent =
                "Please enter all three recovery words.";
            return;
        }

        restoreRecoveryBtn.disabled = true;

        restoreRecoveryStatus.textContent =
            "Verifying your recovery words...";

        try {

            const result =
                await window.oqaviraRestoreEncryptedRecoveryBackup(answers);

            inputs.forEach(input => input.value = "");

            restoreRecoveryStatus.textContent =
                "Recovery successful! " +
                result.conversationCount +
                " conversations restored.";

        } catch (error) {

            console.error("Recovery button failed:", error);

            restoreRecoveryStatus.textContent =
                error.message || "Recovery failed. Please try again.";

        } finally {

            restoreRecoveryBtn.disabled = false;

        }

    });

}

console.log("OQAVIRA three-word recovery restoration ready.");


/* OQAVIRA — ANDROID CHROME VISUAL VIEWPORT */

(function () {

    function updateOqaviraChatViewport() {

        const viewport = window.visualViewport;

        const height = viewport
            ? viewport.height
            : window.innerHeight;

        const offsetTop = viewport
            ? viewport.offsetTop
            : 0;

        document.documentElement.style.setProperty(
            "--oq-chat-vh",
            Math.round(height) + "px"
        );

        document.documentElement.style.setProperty(
            "--oq-chat-vtop",
            Math.round(offsetTop) + "px"
        );
    }

    updateOqaviraChatViewport();

    window.addEventListener(
        "resize",
        updateOqaviraChatViewport
    );

    if (window.visualViewport) {

        window.visualViewport.addEventListener(
            "resize",
            updateOqaviraChatViewport
        );

        window.visualViewport.addEventListener(
            "scroll",
            updateOqaviraChatViewport
        );

    }

})();















/* refresh the Reports queue whenever the admin opens it, so new reports show without a reload */
document.querySelector('#adminDashboard .admin-nav-link[href="#adminReports"]')
    ?.addEventListener("click", () => { loadAdminReports(); });

;
/* =====================================================
   OQAVIRA TOOLS
   Core screen system + Saved screen + Quick Help.
   Other tools (Job Ready Kit, Invoice Maker) register
   themselves with OqTools.register(...).
===================================================== */

(function () {

    /* ---------- small helpers ---------- */

    function el(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined && text !== null) node.textContent = text;
        return node;
    }

    function esc(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function toast(message) {
        if (window.OqToast) window.OqToast(message);
    }

    function money(value) {
        return "₦" + Number(value || 0).toLocaleString("en-NG");
    }

    function store(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            return raw ? JSON.parse(raw) : fallback;
        } catch (error) {
            return fallback;
        }
    }

    function save(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) { /* ignore */ }
    }

    /* Prints a document through a hidden frame so the user can "Save as PDF" */
    function printHtml(title, bodyHtml) {

        const frame = document.createElement("iframe");
        frame.setAttribute("aria-hidden", "true");
        frame.style.cssText =
            "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";
        document.body.appendChild(frame);

        const doc = frame.contentWindow.document;
        doc.open();
        doc.write(
            "<!DOCTYPE html><html><head><meta charset=\"utf-8\"><title>" +
            esc(title) + "</title><style>" +
            "@page{size:A4;margin:16mm}" +
            "*{box-sizing:border-box}" +
            "body{font-family:Arial,Helvetica,sans-serif;color:#18263a;" +
            "font-size:13px;line-height:1.55;margin:0}" +
            "h1,h2,h3,p{margin:0}" +
            "table{border-collapse:collapse;width:100%}" +
            "</style></head><body>" + bodyHtml + "</body></html>"
        );
        doc.close();

        setTimeout(function () {
            try {
                frame.contentWindow.focus();
                frame.contentWindow.print();
            } catch (error) {
                toast("Printing is not available on this device.");
            }
            setTimeout(function () { frame.remove(); }, 60000);
        }, 350);
    }

    /* labelled input / textarea / select. onChange gets the new value */
    let fieldCounter = 0;

    function field(labelText, value, onChange, options) {

        options = options || {};
        fieldCounter += 1;

        const wrap = el("div", "oq-field");
        const id = "oqf" + fieldCounter;

        const label = el("label", "", labelText);
        label.htmlFor = id;

        let control;

        if (options.select) {
            control = document.createElement("select");
            options.select.forEach(function (name) {
                const option = el("option", "", name);
                option.value = name;
                control.appendChild(option);
            });
        } else if (options.multiline) {
            control = document.createElement("textarea");
            control.rows = options.rows || 3;
        } else {
            control = document.createElement("input");
            control.type = options.type || "text";
            if (options.min != null) control.min = options.min;
            if (options.step != null) control.step = options.step;
            if (options.inputMode) control.inputMode = options.inputMode;
        }

        control.id = id;
        if (options.placeholder) control.placeholder = options.placeholder;
        if (options.maxLength) control.maxLength = options.maxLength;
        control.value = value == null ? "" : value;

        control.addEventListener("input", function () { onChange(control.value); });
        control.addEventListener("change", function () { onChange(control.value); });

        wrap.append(label, control);
        wrap.control = control;
        return wrap;
    }

    /* ---------- screen (full page overlay) ---------- */

    const tools = {};
    let current = null;   // { overlay, id }

    function closeScreen(fromHistory) {

        if (!current) return;

        current.overlay.remove();
        current = null;
        document.body.classList.remove("oq-screen-open");

        if (!fromHistory && history.state && history.state.oqTool) {
            history.back();
        }
    }

    function openScreen(id, options) {

        const tool = tools[id];
        if (!tool) return;

        if (current) {
            current.overlay.remove();
            current = null;
        }

        const overlay = el("div", "oq-screen");
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", tool.title);

        const bar = el("header", "oq-screen-bar");
        const back = el("button", "oq-screen-back", "←");
        back.type = "button";
        back.setAttribute("aria-label", "Back");
        back.addEventListener("click", function () { closeScreen(false); });

        const heading = el("div", "oq-screen-heading");
        heading.append(el("h2", "", tool.title), el("small", "", tool.tagline || ""));

        bar.append(back, heading);

        const body = el("div", "oq-screen-body");
        overlay.append(bar, body);
        document.body.appendChild(overlay);
        document.body.classList.add("oq-screen-open");

        current = { overlay: overlay, id: id };

        try {
            history.pushState({ oqTool: id }, "");
        } catch (error) { /* ignore */ }

        overlay.scrollTop = 0;
        tool.open(body, options || {});
    }

    window.addEventListener("popstate", function () {
        if (current) closeScreen(true);
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && current) closeScreen(false);
    });

    window.OqTools = {
        register: function (id, definition) { tools[id] = definition; },
        open: openScreen,
        close: function () { closeScreen(false); },
        el: el,
        esc: esc,
        money: money,
        store: store,
        save: save,
        toast: toast,
        field: field,
        printHtml: printHtml
    };


    /* =====================================================
       SAVED SCREEN
    ===================================================== */

    const KIND_LABEL = { service: "Service", job: "Job", business: "Business" };
    const KIND_BUTTON = { service: "services", job: "jobs", business: "business" };

    function openListing(entry) {

        const target = KIND_BUTTON[entry.kind];
        const button = document.querySelector('[data-dashboard="' + target + '"]');

        closeScreen(false);

        if (button) {
            setTimeout(function () { button.click(); }, 60);
        } else {
            toast("Log in to open this listing.");
        }
    }

    function savedCard(entry, allowRemove) {

        const card = el("article", "oq-saved-card");

        const top = el("div", "oq-saved-top");
        top.append(
            el("span", "oq-pill", KIND_LABEL[entry.kind] || "Item"),
            el("strong", "", entry.title)
        );

        card.appendChild(top);
        if (entry.sub) card.appendChild(el("p", "oq-muted", entry.sub));

        const row = el("div", "oq-row");

        const open = el("button", "oq-btn oq-btn-gold", "Open");
        open.type = "button";
        open.addEventListener("click", function () { openListing(entry); });

        const share = el("button", "oq-btn", "Share");
        share.type = "button";
        share.addEventListener("click", function () {
            if (window.OqShare) window.OqShare.share(entry.kind, entry.data || {});
        });

        row.append(open, share);

        const savedOwner = entry.data &&
            (entry.data.provider_id || entry.data.employer_id || entry.data.owner_id);

        if (savedOwner && typeof window.oqMessageUser === "function") {

            const msg = el("button", "oq-btn oq-btn-green", "💬 Message");
            msg.type = "button";
            msg.addEventListener("click", function () {
                window.oqMessageUser(savedOwner, "");
            });
            row.appendChild(msg);
        }

        if (allowRemove) {
            const remove = el("button", "oq-btn oq-btn-danger", "Remove");
            remove.type = "button";
            remove.addEventListener("click", function () {
                window.OqSaved.remove(entry.kind, entry.id);
                renderSaved();
            });
            row.appendChild(remove);
        }

        card.appendChild(row);
        return card;
    }

    let savedBody = null;

    function renderSaved() {

        if (!savedBody) return;
        savedBody.replaceChildren();

        const saved = window.OqSaved.list();
        const recent = window.OqSaved.recent();

        const savedBlock = el("section", "oq-block");
        savedBlock.appendChild(el("h3", "", "Saved (" + saved.length + ")"));

        if (!saved.length) {
            savedBlock.appendChild(el("p", "oq-muted",
                "Nothing saved yet. Tap ♡ Save on any service, job or business and it will appear here."));
        } else {
            saved.forEach(function (entry) {
                savedBlock.appendChild(savedCard(entry, true));
            });
        }

        savedBody.appendChild(savedBlock);

        const recentBlock = el("section", "oq-block");
        const head = el("div", "oq-block-head");
        head.appendChild(el("h3", "", "Recently viewed"));

        if (recent.length) {
            const clear = el("button", "oq-link", "Clear");
            clear.type = "button";
            clear.addEventListener("click", function () {
                window.OqSaved.clearRecent();
                renderSaved();
            });
            head.appendChild(clear);
        }

        recentBlock.appendChild(head);

        if (!recent.length) {
            recentBlock.appendChild(el("p", "oq-muted",
                "Listings you open will show here."));
        } else {
            recent.forEach(function (entry) {
                recentBlock.appendChild(savedCard(entry, false));
            });
        }

        savedBody.appendChild(recentBlock);
        savedBody.appendChild(el("p", "oq-note",
            "Your saved list is kept on this device only."));
    }

    window.OqTools.register("saved", {
        title: "Saved",
        tagline: "Your saved and recently viewed listings",
        open: function (body) {
            savedBody = body;
            renderSaved();
        }
    });


    /* =====================================================
       QUICK HELP  (guided service finder)
    ===================================================== */

    const QH_CATEGORIES = [
        "Electrical", "Plumbing", "Cleaning", "Carpentry", "Painting",
        "Mechanics", "Phone Repair", "AC Technician", "Other"
    ];

    const NIGERIA_STATES = [
        "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue",
        "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "Gombe",
        "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara",
        "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau",
        "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara", "FCT"
    ];

    function distanceKm(lat1, lon1, lat2, lon2) {
        const rad = Math.PI / 180;
        const dLat = (lat2 - lat1) * rad;
        const dLon = (lon2 - lon1) * rad;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * rad) * Math.cos(lat2 * rad) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    let qhCache = { at: 0, rows: [] };

    async function qhLoadServices() {

        if (Date.now() - qhCache.at < 120000 && qhCache.rows.length) {
            return qhCache.rows;
        }

        if (typeof supabaseClient === "undefined") {
            throw new Error("Please log in to use Quick Help.");
        }

        const { data, error } = await supabaseClient
            .from("services")
            .select("id, provider_id, title, description, category, price, city, state, latitude, longitude")
            .eq("is_active", true)
            .eq("is_verified", true)
            .order("created_at", { ascending: false })
            .limit(300);

        if (error) throw error;

        qhCache = { at: Date.now(), rows: data || [] };
        return qhCache.rows;
    }

    function qhRequest(service) {

        const button = document.querySelector('[data-dashboard="services"]');

        closeScreen(false);

        if (!button || typeof window.openBookingForm !== "function") {
            toast("Log in to request a service.");
            return;
        }

        setTimeout(function () {
            button.click();
            window.openBookingForm(service);
        }, 80);
    }

    function qhPriceSummary(rows) {

        const prices = rows
            .map(function (row) { return Number(row.price); })
            .filter(function (value) { return Number.isFinite(value) && value > 0; })
            .sort(function (a, b) { return a - b; });

        if (!prices.length) return "";

        if (prices.length === 1) return "Price: " + money(prices[0]);

        return "Typical price: " + money(prices[0]) + " – " + money(prices[prices.length - 1]);
    }

    window.OqTools.register("quickhelp", {
        title: "Quick Help",
        tagline: "Find a trusted provider in three taps",
        open: function (body) {

            const state = {
                category: "",
                mode: "",      // "gps" | "manual"
                lat: null,
                lon: null,
                place: "",
                area: ""
            };

            /* step 1 */
            const step1 = el("section", "oq-block");
            step1.appendChild(el("h3", "", "1. What do you need?"));

            const chips = el("div", "oq-chips");
            const cats = ["Anything"].concat(QH_CATEGORIES);

            cats.forEach(function (name) {
                const chip = el("button", "oq-chip", name);
                chip.type = "button";
                chip.addEventListener("click", function () {
                    state.category = name === "Anything" ? "" : name;
                    chips.querySelectorAll(".oq-chip").forEach(function (c) {
                        c.classList.toggle("active", c === chip);
                    });
                });
                chips.appendChild(chip);
            });

            chips.firstChild.classList.add("active");
            step1.appendChild(chips);

            /* step 2 */
            const step2 = el("section", "oq-block");
            step2.appendChild(el("h3", "", "2. Where are you?"));

            const gps = el("button", "oq-btn oq-btn-gold oq-btn-wide", "📍 Use my location");
            gps.type = "button";

            const gpsStatus = el("p", "oq-muted", "");

            gps.addEventListener("click", function () {

                if (!navigator.geolocation) {
                    gpsStatus.textContent = "Location is not available. Choose your state below.";
                    return;
                }

                gpsStatus.textContent = "Finding your location...";

                navigator.geolocation.getCurrentPosition(
                    function (position) {
                        state.mode = "gps";
                        state.lat = position.coords.latitude;
                        state.lon = position.coords.longitude;
                        gpsStatus.textContent = "Location found. Nearest providers will come first.";
                        stateSelect.value = "";
                        areaInput.value = "";
                    },
                    function () {
                        gpsStatus.textContent =
                            "Could not get your location. Choose your state below instead.";
                    },
                    { enableHighAccuracy: false, timeout: 10000 }
                );
            });

            const or = el("p", "oq-or", "or choose a place");

            const stateSelect = el("select", "oq-input");
            const firstOption = el("option", "", "Select your state");
            firstOption.value = "";
            stateSelect.appendChild(firstOption);
            NIGERIA_STATES.forEach(function (name) {
                const option = el("option", "", name === "FCT" ? "Federal Capital Territory (FCT)" : name);
                option.value = name;
                stateSelect.appendChild(option);
            });

            const areaInput = el("input", "oq-input");
            areaInput.type = "text";
            areaInput.placeholder = "City or area (optional), e.g. Ikeja";

            function usePlace() {
                if (stateSelect.value || areaInput.value.trim()) {
                    state.mode = "manual";
                    gpsStatus.textContent = "";
                }
            }
            stateSelect.addEventListener("change", usePlace);
            areaInput.addEventListener("input", usePlace);

            step2.append(gps, gpsStatus, or, stateSelect, areaInput);

            /* go */
            const go = el("button", "oq-btn oq-btn-navy oq-btn-wide", "Find help");
            go.type = "button";

            const results = el("div", "oq-results");
            results.setAttribute("aria-live", "polite");

            go.addEventListener("click", async function () {

                state.place = stateSelect.value;
                state.area = areaInput.value.trim().toLowerCase();

                if (!state.mode) {
                    results.replaceChildren(el("p", "oq-warn",
                        "Please use your location or choose a state first."));
                    return;
                }

                go.disabled = true;
                results.replaceChildren(el("p", "oq-muted", "Searching..."));

                try {

                    const rows = await qhLoadServices();

                    let matches = rows.filter(function (row) {
                        return !state.category || row.category === state.category;
                    });

                    if (state.mode === "manual") {

                        matches = matches.filter(function (row) {
                            const okState = !state.place ||
                                String(row.state || "").toLowerCase() === state.place.toLowerCase();
                            const okArea = !state.area ||
                                String(row.city || "").toLowerCase().indexOf(state.area) !== -1;
                            return okState && okArea;
                        });

                    } else {

                        matches = matches
                            .filter(function (row) {
                                return row.latitude != null && row.longitude != null;
                            })
                            .map(function (row) {
                                return Object.assign({}, row, {
                                    _km: distanceKm(
                                        state.lat, state.lon,
                                        Number(row.latitude), Number(row.longitude)
                                    )
                                });
                            })
                            .filter(function (row) { return row._km <= 50; })
                            .sort(function (a, b) { return a._km - b._km; });
                    }

                    results.replaceChildren();

                    if (!matches.length) {
                        results.appendChild(el("p", "oq-warn",
                            "No providers found for this search yet. Try \"Anything\" or a wider area."));
                        return;
                    }

                    const summary = el("div", "oq-summary");
                    summary.appendChild(el("strong", "",
                        matches.length + (matches.length === 1 ? " provider found" : " providers found")));
                    const price = qhPriceSummary(matches);
                    if (price) summary.appendChild(el("span", "", price));
                    results.appendChild(summary);

                    matches.slice(0, 30).forEach(function (service) {

                        const card = el("article", "oq-saved-card");

                        const top = el("div", "oq-saved-top");
                        top.append(
                            el("span", "oq-pill", service.category || "Service"),
                            el("strong", "", service.title)
                        );
                        card.appendChild(top);

                        const where = [service.city, service.state].filter(Boolean).join(", ");
                        let line = where;
                        if (service._km != null) {
                            line += (line ? " · " : "") + (service._km < 1
                                ? Math.round(service._km * 1000) + " m away"
                                : service._km.toFixed(1) + " km away");
                        }
                        if (line) card.appendChild(el("p", "oq-muted", line));

                        if (service.description) {
                            const text = service.description.length > 120
                                ? service.description.slice(0, 120) + "…" : service.description;
                            card.appendChild(el("p", "", text));
                        }

                        card.appendChild(el("p", "oq-price",
                            service.price == null || service.price === ""
                                ? "Price: ask the provider"
                                : money(service.price)));

                        const row = el("div", "oq-row");
                        const request = el("button", "oq-btn oq-btn-gold", "Request this service");
                        request.type = "button";
                        request.addEventListener("click", function () { qhRequest(service); });
                        row.appendChild(request);
                        card.appendChild(row);

                        if (typeof window.makeShareBar === "function") {
                            card.appendChild(window.makeShareBar("service", service));
                        }

                        results.appendChild(card);
                    });

                    const safety = el("div", "oq-safety");
                    safety.append(
                        el("strong", "", "Stay safe"),
                        el("p", "", "Agree the price before work starts, and do not pay the full amount upfront. " +
                            "Keep your conversation on OQAVIRA.")
                    );
                    results.appendChild(safety);

                } catch (error) {
                    console.error("Quick Help error:", error);
                    results.replaceChildren(el("p", "oq-warn",
                        error && error.message ? error.message : "Something went wrong. Please try again."));
                } finally {
                    go.disabled = false;
                }
            });

            body.append(step1, step2, go, results);
        }
    });


    /* =====================================================
       HUB: cards on the public page and the dashboard
    ===================================================== */

    function toolCard(config, cardClass) {

        const card = el("article", cardClass);
        card.appendChild(el("div", "division-icon", config.icon));
        card.appendChild(el("h3", "", config.title));
        card.appendChild(el("p", "", config.text));

        const button = el("button", "btn btn-outline oq-hub-btn", config.button);
        button.type = "button";
        button.addEventListener("click", config.onClick);
        card.appendChild(button);

        return card;
    }

    function addDashboardCards() {

        const grid = document.querySelector("#dashboard .dashboard-grid");
        if (!grid || grid.dataset.oqTools) return;
        grid.dataset.oqTools = "1";

        [
            { icon: "🧭", title: "Quick Help", text: "Tell us what you need and where you are. We show the nearest providers.",
              button: "Find help now", onClick: function () { openScreen("quickhelp"); } },
            { icon: "🎓", title: "Job Ready Kit", text: "Build a CV, write a cover letter, prepare for interviews and track your applications.",
              button: "Open Job Ready Kit", onClick: function () { openScreen("career"); } },
            { icon: "🧾", title: "Invoice Maker", text: "Create a clean invoice or quote for your customer and share it as a PDF.",
              button: "Create an invoice", onClick: function () { openScreen("invoice"); } },
            { icon: "❤️", title: "Saved", text: "Services, jobs and businesses you saved, plus what you viewed recently.",
              button: "Open Saved", onClick: function () { openScreen("saved"); } }
        ].forEach(function (config) {
            grid.appendChild(toolCard(config, "dashboard-card"));
        });
    }

    function addPublicSection() {

        const anchor = document.getElementById("services");
        if (!anchor || document.getElementById("oqFreeTools")) return;

        const section = el("section", "divisions oq-free-tools");
        section.id = "oqFreeTools";

        const heading = el("div", "section-heading");
        heading.append(
            el("span", "eyebrow", "FREE TOOLS"),
            el("h2", "", "Useful Tools. No Sign-up Needed."),
            el("p", "", "Build a CV, prepare for interviews or create an invoice right now. " +
                "Everything stays on your phone.")
        );

        const grid = el("div", "division-grid");

        [
            { icon: "🎓", title: "Job Ready Kit", text: "Make a professional CV and cover letter, and track the jobs you apply for.",
              button: "Build my CV", onClick: function () { openScreen("career", { tab: "cv" }); } },
            { icon: "🧾", title: "Invoice Maker", text: "Create a neat invoice or quote for your customer and download it as a PDF.",
              button: "Create an invoice", onClick: function () { openScreen("invoice"); } },
            { icon: "🎤", title: "Interview Tips", text: "Common questions, simple answers and how to stay safe from job scams.",
              button: "Read the tips", onClick: function () { openScreen("career", { tab: "tips" }); } }
        ].forEach(function (config) {
            grid.appendChild(toolCard(config, "division-card"));
        });

        section.append(heading, grid);
        anchor.insertAdjacentElement("afterend", section);
    }

    function init() {
        addPublicSection();
        addDashboardCards();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

})();

;
/* =====================================================
   OQAVIRA COMMUNITY
   Feed-first community page: post bar, tags, photos,
   likes, comments with replies, share, report, edit, delete.

   Works with the tables/functions from
   oqavira-community-upgrade.sql. If that file has not been
   run yet, the page still works in a simpler mode.
===================================================== */

(function () {

    const T = window.OqTools;
    const section = document.getElementById("communityFeed");

    if (!T || !section || typeof supabaseClient === "undefined") return;

    const el = T.el;
    const toast = T.toast;

    const PAGE_SIZE = 12;
    const MAX_PHOTOS = 4;
    const MAX_CHARS = 3000;
    const SHORT_POST = 180;          // coloured background only on short text posts
    const COLLAPSE_AT = 300;         // "See more" after this many characters
    const COOLDOWN_MS = 20000;       // wait between posts
    const COOLDOWN_KEY = "oq_last_post_at";
    const BUCKET = "community-image";

    const CATEGORIES = ["Job tip", "Service offer", "Business news", "Question", "Announcement"];

    const COLOURS = [
        { value: "#1877f2", text: "#ffffff", name: "Blue" },
        { value: "#a900e8", text: "#ffffff", name: "Purple" },
        { value: "#e91e63", text: "#ffffff", name: "Pink" },
        { value: "#e85d04", text: "#ffffff", name: "Orange" },
        { value: "#168653", text: "#ffffff", name: "Green" },
        { value: "#0b1f3a", text: "#ffffff", name: "Navy" },
        { value: "#d4a017", text: "#0b1f3a", name: "Gold" }
    ];

    const state = {
        me: null,
        category: "",
        offset: 0,
        posts: [],
        more: false,
        loading: false,
        basic: false,            // true when the SQL upgrade has not been run
        verified: new Set(),
        names: {},
        group: null,             // a group being viewed, or null for the main feed
        search: ""              // words or #tag being searched, or empty
    };

    /* ---------- small helpers ---------- */

    function missing(error) {
        if (!error) return false;
        const text = String(error.code) + " " + String(error.message);
        return /PGRST202|PGRST204|PGRST205|42883|42703|42P01|Could not find|does not exist/i.test(text);
    }

    /* messages from our own safety rules start with "OQAVIRA:" */
    function friendly(error, fallback) {
        const text = String((error && error.message) || "");
        if (/^OQAVIRA:/.test(text)) return text.replace(/^OQAVIRA:\s*/, "");
        return fallback || text || "Something went wrong. Please try again.";
    }

    function timeAgo(iso) {
        const seconds = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
        if (seconds < 60) return "Just now";
        const minutes = Math.round(seconds / 60);
        if (minutes < 60) return minutes + " min ago";
        const hours = Math.round(minutes / 60);
        if (hours < 24) return hours + (hours === 1 ? " hour ago" : " hours ago");
        const days = Math.round(hours / 24);
        if (days < 7) return days + (days === 1 ? " day ago" : " days ago");
        return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
    }

    function initials(name) {
        const parts = String(name || "?").trim().split(/\s+/).slice(0, 2);
        return parts.map(function (p) { return p.charAt(0).toUpperCase(); }).join("") || "?";
    }

    function avatar(url, name, size) {

        const box = el("span", "ocm-avatar" + (size ? " " + size : ""));

        if (url) {
            const img = document.createElement("img");
            img.src = url;
            img.alt = "";
            img.loading = "lazy";
            img.addEventListener("error", function () {
                img.remove();
                box.textContent = initials(name);
            });
            box.appendChild(img);
        } else {
            box.textContent = initials(name);
        }

        return box;
    }

    function plural(n, one, many) {
        return n + " " + (n === 1 ? one : many);
    }

    function lockScroll(on) {
        document.body.classList.toggle("oq-screen-open", on);
    }

    /* ---------- who am I ---------- */

    async function loadMe() {

        const { data } = await supabaseClient.auth.getUser();
        const user = data && data.user;

        if (!user) {
            state.me = null;
            return null;
        }

        let profile = null;
        try {
            const result = await supabaseClient
                .from("profiles")
                .select("first_name, last_name, display_name, username, avatar_url, profile_photo_url")
                .eq("user_id", user.id)
                .maybeSingle();
            profile = result.data;
        } catch (error) { /* keep fallback */ }

        const full = profile
            ? [profile.first_name, profile.last_name].filter(Boolean).join(" ") : "";

        state.me = {
            id: user.id,
            name: (profile && (profile.display_name || full || profile.username)) || "You",
            first: (profile && profile.first_name) || "",
            avatar: profile ? (profile.avatar_url || profile.profile_photo_url || "") : ""
        };

        return state.me;
    }

    /* name lookup used only when the SQL upgrade is missing */
    async function nameFor(userId) {

        if (state.names[userId]) return state.names[userId];

        let result = { name: "OQAVIRA member", avatar: "" };

        try {
            const { data } = await supabaseClient.rpc("get_public_profiles", { p_user_id: userId });
            const row = Array.isArray(data) ? data[0] : data;
            if (row) {
                const full = [row.first_name, row.last_name].filter(Boolean).join(" ");
                result = {
                    name: row.display_name || full || row.username || result.name,
                    avatar: row.avatar_url || row.profile_photo_url || ""
                };
            }
        } catch (error) { /* keep fallback */ }

        state.names[userId] = result;
        return result;
    }

    /* verified providers and approved businesses get a badge */
    async function loadVerified(ids) {

        const unique = Array.from(new Set(ids)).filter(function (id) {
            return id && !state.verified.has(id);
        });
        if (!unique.length) return;

        if (window.OqBadge && await window.OqBadge.load(unique)) {
            unique.forEach(function (id) { if (window.OqBadge.get(id)) state.verified.add(id); });
            return;
        }

        try {
            const services = await supabaseClient
                .from("services").select("provider_id")
                .in("provider_id", unique).eq("is_verified", true).eq("is_active", true);
            (services.data || []).forEach(function (row) { state.verified.add(row.provider_id); });
        } catch (error) { /* optional */ }

        try {
            const businesses = await supabaseClient
                .from("businesses").select("owner_id")
                .in("owner_id", unique).eq("status", "approved");
            (businesses.data || []).forEach(function (row) { state.verified.add(row.owner_id); });
        } catch (error) { /* optional */ }
    }

    /* ---------- loading posts ---------- */

    async function fetchPage(offset) {

        if (state.search) {
            const found = await supabaseClient.rpc("community_search", {
                p_q: state.search, p_limit: PAGE_SIZE + 1, p_offset: offset
            });
            if (found.error) throw found.error;
            state.basic = false;
            return found.data || [];
        }

        const feedArgs = {
            p_limit: PAGE_SIZE + 1,
            p_offset: offset,
            p_category: state.category || null
        };

        /* only sent inside a group, so the main feed works before the groups SQL is run */
        if (state.group) feedArgs.p_group_id = state.group.id;

        const rpc = await supabaseClient.rpc("community_feed", feedArgs);

        if (!rpc.error) {
            state.basic = false;
            return rpc.data || [];
        }

        if (!missing(rpc.error) || state.group) throw rpc.error;

        /* SQL upgrade not run yet: plain list */
        state.basic = true;

        const plain = await supabaseClient
            .from("posts")
            .select("id, user_id, content, image_url, created_at")
            .order("created_at", { ascending: false })
            .range(offset, offset + PAGE_SIZE);

        if (plain.error) throw plain.error;

        const rows = plain.data || [];

        await Promise.all(rows.map(async function (row) {
            const who = await nameFor(row.user_id);
            row.author_name = who.name;
            row.author_avatar = who.avatar;
            row.like_count = 0;
            row.comment_count = 0;
            row.liked_by_me = false;
        }));

        return rows;
    }

    /* ---------- page skeleton ---------- */

    const ui = {};

    function buildPage() {

        section.replaceChildren();

        const topbar = el("div", "ocm-topbar");
        const back = el("button", "ocm-back", "←");
        back.type = "button";
        back.setAttribute("aria-label", "Back to dashboard");
        back.addEventListener("click", closePage);
        topbar.append(back, el("h2", "", "Community"), el("span", "ocm-brand", "OQAVIRA"));
        if (window.OqNotify) topbar.insertBefore(window.OqNotify.bell(), topbar.querySelector(".ocm-brand"));

        if (window.OqFind) {
            const find = window.OqFind.searchButton();
            find.classList.add("ocm-find");
            topbar.insertBefore(find, topbar.querySelector(".ocm-brand"));
        }

        ui.modBtn = el("button", "ocm-mod hidden", "🛡");
        ui.modBtn.type = "button";
        ui.modBtn.title = "Moderation";
        ui.modBtn.setAttribute("aria-label", "Moderation");
        ui.modBtn.addEventListener("click", openRestricted);
        topbar.insertBefore(ui.modBtn, topbar.querySelector(".ocm-brand"));

        /* the "What's on your mind" bar */
        const launcher = el("div", "ocm-launcher");
        const row = el("div", "ocm-launcher-row");
        ui.launcherAvatar = el("span", "ocm-launcher-avatar");
        const prompt = el("button", "ocm-prompt", "What's on your mind?");
        prompt.type = "button";
        ui.prompt = prompt;
        prompt.addEventListener("click", function () { openComposer({}); });
        row.append(ui.launcherAvatar, prompt);

        const quick = el("div", "ocm-launcher-quick");
        const photo = el("button", "ocm-quick", "📷 Photo");
        photo.type = "button";
        photo.addEventListener("click", function () { openComposer({ photos: true }); });
        const tag = el("button", "ocm-quick", "🏷 Add a tag");
        tag.type = "button";
        tag.addEventListener("click", function () { openComposer({}); });
        const colour = el("button", "ocm-quick", "🎨 Colour");
        colour.type = "button";
        colour.addEventListener("click", function () { openComposer({ colour: true }); });
        const groupsBtn = el("button", "ocm-quick", "👥 Groups");
        groupsBtn.type = "button";
        groupsBtn.addEventListener("click", function () { T.open("groups"); });
        quick.append(photo, tag, colour, groupsBtn);
        launcher.append(row, quick);

        /* filter chips */
        ui.chips = el("div", "ocm-chips");
        ["All"].concat(CATEGORIES).forEach(function (name) {
            const chip = el("button", "ocm-chip" + (name === "All" ? " active" : ""), name);
            chip.type = "button";
            chip.addEventListener("click", function () {
                state.category = name === "All" ? "" : name;
                ui.chips.querySelectorAll(".ocm-chip").forEach(function (c) {
                    c.classList.toggle("active", c === chip);
                });
                reloadFeed();
            });
            ui.chips.appendChild(chip);
        });

        ui.feed = el("div", "ocm-feed");
        ui.feed.setAttribute("aria-live", "polite");
        ui.moreWrap = el("div", "ocm-more-wrap");

        ui.groupBar = el("div", "ocm-group-bar hidden");
        ui.searchBar = el("div", "ocm-search-bar hidden");
        ui.launcher = launcher;

        ui.stories = el("div", "ocm-stories hidden");

        section.append(topbar, ui.groupBar, ui.searchBar, launcher, ui.stories, ui.chips, ui.feed, ui.moreWrap);
    }

    function paintMe() {

        if (!ui.launcherAvatar) return;

        ui.launcherAvatar.replaceChildren(
            avatar(state.me && state.me.avatar, state.me && state.me.name, "ocm-avatar-md")
        );

        if (ui.prompt) {
            ui.prompt.textContent = state.me && state.me.first
                ? "What's on your mind, " + state.me.first + "?"
                : "What's on your mind?";
        }
    }

    /* ---------- feed states ---------- */

    function showSkeleton() {
        ui.feed.replaceChildren();
        for (let i = 0; i < 3; i++) {
            const card = el("div", "ocm-card ocm-skel");
            card.append(
                el("div", "ocm-skel-line short"),
                el("div", "ocm-skel-line"),
                el("div", "ocm-skel-line"),
                el("div", "ocm-skel-line short")
            );
            ui.feed.appendChild(card);
        }
    }

    function showError(message) {
        ui.feed.replaceChildren();
        const box = el("div", "ocm-empty");
        box.append(
            el("div", "ocm-empty-icon", "⚠️"),
            el("h3", "", "Could not load the community"),
            el("p", "", message || "Please check your connection and try again.")
        );
        const retry = el("button", "oq-btn oq-btn-gold", "Try again");
        retry.type = "button";
        retry.addEventListener("click", reloadFeed);
        box.appendChild(retry);
        ui.feed.appendChild(box);
    }

    function showEmpty() {
        ui.feed.replaceChildren();
        const box = el("div", "ocm-empty");
        if (state.search) {
            box.append(el("div", "ocm-empty-icon", "🔍"), el("h3", "", "No posts found"),
                el("p", "", "Try different words, or a #tag people use."));
            ui.feed.appendChild(box);
            return;
        }
        box.append(
            el("div", "ocm-empty-icon", "💬"),
            el("h3", "", state.category ? "No " + state.category + " posts yet" : "No posts yet"),
            el("p", "", "Be the first to share something with the OQAVIRA community.")
        );
        const start = el("button", "oq-btn oq-btn-gold", "Create a post");
        start.type = "button";
        start.addEventListener("click", function () { openComposer({}); });
        box.appendChild(start);
        ui.feed.appendChild(box);
    }

    async function reloadFeed() {

        if (state.loading) { state.again = true; return; }
        state.loading = true;
        state.again = false;
        state.offset = 0;
        state.posts = [];
        ui.moreWrap.replaceChildren();
        showSkeleton();

        try {
            const rows = await fetchPage(0);
            ui.chips.classList.toggle("hidden", state.basic);

            state.more = rows.length > PAGE_SIZE;
            state.posts = rows.slice(0, PAGE_SIZE);
            state.offset = state.posts.length;

            await loadVerified(state.posts.map(function (p) { return p.user_id; }));

            ui.feed.replaceChildren();
            if (!state.posts.length) {
                showEmpty();
            } else {
                state.posts.forEach(function (post) { ui.feed.appendChild(renderPost(post)); });
            }
            paintMore();

        } catch (error) {
            console.error("Community feed error:", error);
            showError(error && error.message);
        } finally {
            state.loading = false;
            if (state.again) reloadFeed();
        }
    }

    function paintMore() {

        ui.moreWrap.replaceChildren();
        if (!state.more) return;

        const button = el("button", "oq-btn oq-btn-wide", "Load more posts");
        button.type = "button";
        button.addEventListener("click", async function () {

            button.disabled = true;
            button.textContent = "Loading...";

            try {
                const rows = await fetchPage(state.offset);
                const page = rows.slice(0, PAGE_SIZE);

                state.more = rows.length > PAGE_SIZE;
                state.offset += page.length;
                state.posts = state.posts.concat(page);

                await loadVerified(page.map(function (p) { return p.user_id; }));
                page.forEach(function (post) { ui.feed.appendChild(renderPost(post)); });
                paintMore();

            } catch (error) {
                button.disabled = false;
                button.textContent = "Load more posts";
                toast("Could not load more posts");
            }
        });

        ui.moreWrap.appendChild(button);
    }

    /* ---------- one post ---------- */

    function postImages(post) {
        if (Array.isArray(post.image_urls) && post.image_urls.length) return post.image_urls;
        return post.image_url ? [post.image_url] : [];
    }

    function openProfile(userId, name) {
        if (typeof window.oqOpenProfile === "function") window.oqOpenProfile(userId, name);
    }

    /* shows text with tappable #hashtags */
    function fillText(node, text) {

        node.replaceChildren();

        String(text).split(/(#[A-Za-z0-9_]{2,30})/g).forEach(function (part) {
            if (/^#[A-Za-z0-9_]{2,30}$/.test(part)) {
                const tag = el("button", "ocm-hashtag", part);
                tag.type = "button";
                tag.addEventListener("click", function () { searchPosts(part); });
                node.appendChild(tag);
            } else if (part) {
                node.appendChild(document.createTextNode(part));
            }
        });
    }

    function renderPost(post) {

        const card = el("article", "ocm-card");
        card.dataset.postId = post.id;

        /* header */
        const head = el("div", "ocm-head");
        const headAvatar = avatar(post.author_avatar, post.author_name, "ocm-avatar-md");
        headAvatar.classList.add("ocm-link");
        headAvatar.addEventListener("click", function () { openProfile(post.user_id, post.author_name); });
        head.appendChild(headAvatar);

        const who = el("div", "ocm-who");
        const nameLine = el("div", "ocm-name-line");
        const authorName = el("strong", "ocm-link", post.author_name || "OQAVIRA member");
        authorName.addEventListener("click", function () { openProfile(post.user_id, post.author_name); });
        nameLine.appendChild(authorName);

        if (state.verified.has(post.user_id)) {
            const badge = (window.OqBadge && window.OqBadge.get(post.user_id)) ? window.OqBadge.make(post.user_id) : el("span", "ocm-verified", "✓");
            badge.title = badge.title || "Verified provider or business";
            badge.setAttribute("aria-label", "Verified");
            nameLine.appendChild(badge);
        }

        const metaLine = el("div", "ocm-meta");
        metaLine.appendChild(el("span", "", timeAgo(post.created_at)));
        if (post.is_pinned) metaLine.appendChild(el("span", "ocm-pin", "📌 Pinned"));
        if (post.category) metaLine.appendChild(el("span", "ocm-tag", post.category));

        who.append(nameLine, metaLine);

        const menu = el("button", "ocm-menu", "⋯");
        menu.type = "button";
        menu.setAttribute("aria-label", "Post options");
        menu.addEventListener("click", function () { openMenu(post, card); });

        head.append(who, menu);
        card.appendChild(head);

        /* body */
        const images = postImages(post);
        const text = post.content || "";
        const coloured = post.bg_color && !images.length && text.length <= SHORT_POST;

        if (coloured) {
            const colour = COLOURS.find(function (c) { return c.value === post.bg_color; });
            const block = el("div", "ocm-colour-post", text);
            block.style.background = post.bg_color;
            block.style.color = colour ? colour.text : "#ffffff";
            card.appendChild(block);
        } else if (text) {
            const body = el("p", "ocm-text");
            if (text.length > COLLAPSE_AT) {
                let open = false;
                const paint = function () {
                    fillText(body, open ? text + " " : text.slice(0, COLLAPSE_AT).trimEnd() + "… ");
                    const toggle = el("button", "ocm-link", open ? "See less" : "See more");
                    toggle.type = "button";
                    toggle.addEventListener("click", function () { open = !open; paint(); });
                    body.appendChild(toggle);
                };
                paint();
            } else {
                fillText(body, text);
            }
            card.appendChild(body);
        }

        if (images.length) card.appendChild(renderPhotos(images));

        /* counts */
        const counts = el("div", "ocm-counts");
        const likeCount = el("span", "", "");
        const commentCount = el("button", "ocm-link ocm-count-btn", "");
        commentCount.type = "button";
        counts.append(likeCount, commentCount);

        function paintCounts() {
            likeCount.textContent = post.like_count > 0 ? "❤️ " + post.like_count : "";
            commentCount.textContent = post.comment_count > 0
                ? plural(Number(post.comment_count), "comment", "comments") : "";
        }
        paintCounts();
        card.appendChild(counts);

        /* actions */
        const actions = el("div", "ocm-actions");

        const like = el("button", "ocm-action", "");
        like.type = "button";
        function paintLike() {
            like.textContent = post.liked_by_me ? "❤️ Liked" : "🤍 Like";
            like.classList.toggle("on", !!post.liked_by_me);
        }
        paintLike();

        like.addEventListener("click", async function () {

            if (!state.me) { toast("Please log in"); return; }

            const was = !!post.liked_by_me;
            post.liked_by_me = !was;
            post.like_count = Math.max(0, Number(post.like_count || 0) + (was ? -1 : 1));
            paintLike();
            paintCounts();

            const result = was
                ? await supabaseClient.from("post_likes").delete()
                    .eq("post_id", post.id).eq("user_id", state.me.id)
                : await supabaseClient.from("post_likes")
                    .insert({ post_id: post.id, user_id: state.me.id });

            if (result.error && result.error.code !== "23505") {
                post.liked_by_me = was;
                post.like_count = Math.max(0, Number(post.like_count || 0) + (was ? 1 : -1));
                paintLike();
                paintCounts();
                toast("Could not save your like");
            }
        });

        const comment = el("button", "ocm-action", "💬 Comment");
        comment.type = "button";

        const share = el("button", "ocm-action", "↗ Share");
        share.type = "button";
        share.addEventListener("click", function () { sharePost(post); });

        if (!state.basic) actions.appendChild(like);
        actions.append(comment, share);

        if (!(state.me && state.me.id === post.user_id) && typeof window.oqMessageUser === "function") {
            const message = el("button", "ocm-action", "✉️ Message");
            message.type = "button";
            message.addEventListener("click", function () {
                window.oqMessageUser(post.user_id, post.author_name || "");
            });
            actions.appendChild(message);
        }
        card.appendChild(actions);

        /* comments panel */
        const panel = el("div", "ocm-comments hidden");
        card.appendChild(panel);

        function toggleComments() {
            const open = panel.classList.toggle("hidden") === false;
            if (open) openComments(post, panel, function (delta) {
                post.comment_count = Math.max(0, Number(post.comment_count || 0) + delta);
                paintCounts();
            });
        }

        comment.addEventListener("click", toggleComments);
        commentCount.addEventListener("click", toggleComments);

        return card;
    }

    function renderPhotos(images) {

        const shown = images.slice(0, MAX_PHOTOS);
        const grid = el("div", "ocm-photos n" + shown.length);

        shown.forEach(function (url, index) {

            const cell = el("button", "ocm-photo");
            cell.type = "button";
            cell.setAttribute("aria-label", "Open photo " + (index + 1));

            const img = document.createElement("img");
            img.src = url;
            img.alt = "Post photo";
            img.loading = "lazy";
            cell.appendChild(img);

            cell.addEventListener("click", function () { openViewer(images, index); });
            grid.appendChild(cell);
        });

        return grid;
    }

    function openViewer(images, start) {

        let index = start;

        const overlay = el("div", "ocm-viewer");
        const img = document.createElement("img");
        img.alt = "Photo";

        const close = el("button", "ocm-viewer-close", "✕");
        close.type = "button";
        close.setAttribute("aria-label", "Close");

        const prev = el("button", "ocm-viewer-nav prev", "‹");
        prev.type = "button";
        const next = el("button", "ocm-viewer-nav next", "›");
        next.type = "button";

        function paint() {
            img.src = images[index];
            prev.classList.toggle("hidden", images.length < 2);
            next.classList.toggle("hidden", images.length < 2);
        }

        prev.addEventListener("click", function (e) {
            e.stopPropagation();
            index = (index - 1 + images.length) % images.length;
            paint();
        });
        next.addEventListener("click", function (e) {
            e.stopPropagation();
            index = (index + 1) % images.length;
            paint();
        });

        function shut() { overlay.remove(); }
        close.addEventListener("click", shut);
        overlay.addEventListener("click", function (e) { if (e.target === overlay) shut(); });

        overlay.append(img, close, prev, next);
        document.body.appendChild(overlay);
        paint();
    }

    /* ---------- share ---------- */

    async function sharePost(post) {

        const text = String(post.content || "");
        const snippet = text.length > 140 ? text.slice(0, 140) + "…" : text;
        const message = (post.author_name || "A member") + " on OQAVIRA" +
            (snippet ? ": " + snippet : "");
        const link = window.OqShare ? window.OqShare.link() : location.href;

        if (navigator.share) {
            try {
                await navigator.share({ title: "OQAVIRA", text: message, url: link });
                return;
            } catch (error) {
                if (error && error.name === "AbortError") return;
            }
        }

        if (window.OqShare) {
            const ok = await window.OqShare.copy(message + "\n" + link);
            toast(ok ? "Link copied" : "Could not share");
        }
    }

    /* ---------- ⋯ menu ---------- */

    function openMenu(post, card) {

        const overlay = el("div", "ocm-sheet-overlay");
        const sheet = el("div", "ocm-sheet");
        sheet.setAttribute("role", "menu");

        function item(label, className, handler) {
            const button = el("button", "ocm-sheet-item " + (className || ""), label);
            button.type = "button";
            button.addEventListener("click", function () {
                overlay.remove();
                handler();
            });
            sheet.appendChild(button);
        }

        item("↗ Share post", "", function () { sharePost(post); });

        const mine = state.me && state.me.id === post.user_id;

        if (mine) {
            item("✏️ Edit post", "", function () { openComposer({ edit: post, card: card }); });
            item("🗑 Delete post", "danger", function () { deletePost(post, card); });
        } else {
            item("💬 Message " + (post.author_name || "author"), "", function () {
                if (typeof window.oqMessageUser === "function") {
                    window.oqMessageUser(post.user_id, post.author_name || "");
                }
            });
            item("🚩 Report post", "", function () {
                /* uses the same reason picker and admin queue as every other report */
                makeReportButton("post", post.id, post.user_id).click();
            });
        }

        if (state.isAdmin) {

            item(post.is_pinned ? "📌 Unpin post" : "📌 Pin to top", "", function () { adminPin(post); });

            if (!mine) {
                item("⛔ Restrict this member", "danger", function () { adminRestrict(post); });
                item("🗑 Delete (admin)", "danger", function () { adminDelete(post, card); });
            }
        }

        const cancel = el("button", "ocm-sheet-item cancel", "Cancel");
        cancel.type = "button";
        cancel.addEventListener("click", function () { overlay.remove(); });
        sheet.appendChild(cancel);

        overlay.addEventListener("click", function (e) { if (e.target === overlay) overlay.remove(); });
        overlay.appendChild(sheet);
        document.body.appendChild(overlay);
    }

    /* ---------- admin tools ---------- */

    function adminFail(error) {
        const gone = missing(error);
        toast(gone ? "Run oqavira-safety.sql in Supabase first" : friendly(error, "Could not do that"));
    }

    async function adminPin(post) {

        const next = !post.is_pinned;
        const result = await supabaseClient.rpc("admin_pin_post", { p_post_id: post.id, p_pinned: next });

        if (result.error) { adminFail(result.error); return; }

        toast(next ? "Pinned to the top" : "Unpinned");
        reloadFeed();
    }

    async function adminRestrict(post) {

        const name = post.author_name || "this member";

        if (!window.confirm("Restrict " + name + "?\n\nThey will no longer be able to post or comment, and their posts will be hidden.")) return;

        const reason = window.prompt("Reason (only admins see this). You can leave it empty:", "") || "";

        const result = await supabaseClient.rpc("admin_ban_user", { p_user_id: post.user_id, p_reason: reason });

        if (result.error) { adminFail(result.error); return; }

        toast(name + " is restricted");
        reloadFeed();
    }

    async function adminDelete(post, card) {

        if (!window.confirm("Delete this post as admin? This cannot be undone.")) return;

        const result = await supabaseClient.rpc("admin_delete_post", { p_post_id: post.id });

        if (result.error) { adminFail(result.error); return; }

        card.remove();
        state.posts = state.posts.filter(function (p) { return p.id !== post.id; });
        if (!state.posts.length) showEmpty();
        toast("Post deleted");
    }

    function openRestricted() {

        T.open("restricted");
    }

    const restrictedTab = {
        open: function (body) {

            async function draw() {

                body.replaceChildren(el("p", "oq-note", "Loading…"));

                const result = await supabaseClient.rpc("admin_list_bans");

                if (result.error) {
                    body.replaceChildren(el("p", "oq-note",
                        missing(result.error) ? "Run oqavira-safety.sql in Supabase first." : friendly(result.error, "Could not load the list.")));
                    return;
                }

                const rows = result.data || [];

                if (!rows.length) {
                    body.replaceChildren(el("p", "oq-note", "No restricted members."));
                    return;
                }

                body.replaceChildren();

                rows.forEach(function (row) {

                    const item = el("div", "ocm-restricted-item", "");
                    const info = el("div", "", "");
                    info.appendChild(el("strong", "", row.member_name || "OQAVIRA member"));
                    info.appendChild(el("div", "ocm-restricted-reason", row.reason || "No reason written"));
                    info.appendChild(el("small", "", timeAgo(row.created_at)));

                    const undo = el("button", "btn btn-outline", "Remove restriction");
                    undo.type = "button";
                    undo.addEventListener("click", async function () {
                        undo.disabled = true;
                        const res = await supabaseClient.rpc("admin_unban_user", { p_user_id: row.user_id });
                        if (res.error) { adminFail(res.error); undo.disabled = false; return; }
                        toast("Restriction removed");
                        draw();
                    });

                    item.append(info, undo);
                    body.appendChild(item);
                });
            }

            draw();
        }
    };

    /* ---------- reports for stories and groups ---------- */

    REPORT_TYPE_NAMES.story = "story";
    REPORT_TYPE_NAMES.group = "group";

    async function reportItem(type, id, onDone) {

        if (typeof askReportReason !== "function") return;

        const picked = await askReportReason(type);

        if (!picked) { if (onDone) onDone(); return; }

        const result = await supabaseClient.rpc("report_content", {
            p_type: type, p_id: id, p_reason: picked.reason, p_details: picked.details || null
        });

        if (result.error) {
            toast(missing(result.error)
                ? "Run oqavira-trust-and-growth.sql in Supabase first"
                : friendly(result.error, "Could not send the report"));
        } else {
            toast(result.data === false ? "You already reported this" : "Thanks. Our admins will review it.");
        }

        if (onDone) onDone();
    }

    const reportsTab = {
        open: function (body) {

            async function draw() {

                body.replaceChildren(el("p", "oq-note", "Loading…"));

                const result = await supabaseClient.rpc("admin_list_content_reports", { p_status: "open" });

                if (result.error) {
                    body.replaceChildren(el("p", "oq-note", missing(result.error)
                        ? "Run oqavira-trust-and-growth.sql in Supabase first."
                        : friendly(result.error, "Could not load reports.")));
                    return;
                }

                const rows = result.data || [];

                if (!rows.length) {
                    body.replaceChildren(el("p", "oq-note", "No open reports for stories or groups. 🎉"));
                    return;
                }

                body.replaceChildren();

                rows.forEach(function (row) {

                    const card = el("div", "ocm-report-card", "");

                    card.appendChild(el("strong", "", (row.target_type === "story" ? "📖 Story: " : "👥 Group: ") + (row.target_title || "(removed)")));
                    card.appendChild(el("div", "ocm-report-line", "By " + (row.owner_name || "unknown")));
                    card.appendChild(el("div", "ocm-report-line", "Reason: " + row.reason +
                        (Number(row.report_count) > 1 ? " · " + row.report_count + " reports" : "")));

                    if (row.details) card.appendChild(el("div", "ocm-report-line", "“" + row.details + "”"));
                    card.appendChild(el("small", "", "Reported by " + (row.reporter_name || "a member") + " · " + timeAgo(row.created_at)));

                    const actions = el("div", "ocm-group-actions", "");

                    const remove = el("button", "oq-btn oq-btn-danger", "Remove");
                    remove.type = "button";
                    const dismiss = el("button", "oq-btn", "Dismiss");
                    dismiss.type = "button";

                    function act(action, question) {
                        return async function () {

                            if (question && !window.confirm(question)) return;

                            remove.disabled = dismiss.disabled = true;

                            const res = await supabaseClient.rpc("admin_resolve_content_report", {
                                p_report_id: row.id, p_action: action
                            });

                            if (res.error) {
                                toast(friendly(res.error, "Could not do that"));
                                remove.disabled = dismiss.disabled = false;
                                return;
                            }

                            toast(action === "remove" ? "Removed" : "Dismissed");
                            draw();
                        };
                    }

                    remove.addEventListener("click", act("remove", "Remove this " + row.target_type + "? This cannot be undone."));
                    dismiss.addEventListener("click", act("dismiss", null));

                    actions.append(remove, dismiss);
                    card.appendChild(actions);
                    body.appendChild(card);
                });
            }

            draw();
        }
    };

    T.register("restricted", {
        title: "Moderation",
        tagline: "Reports and restricted members",
        open: function (body) {

            const tabs = el("div", "ocm-group-tabs", "");
            const a = el("button", "ocm-group-tab active", "Reports");
            const b = el("button", "ocm-group-tab", "Restricted");
            a.type = b.type = "button";
            tabs.append(a, b);

            const area = el("div", "", "");
            body.append(tabs, area);

            function show(tab, which) {
                a.classList.toggle("active", which === 0);
                b.classList.toggle("active", which === 1);
                area.replaceChildren();
                tab.open(area);
            }

            a.addEventListener("click", function () { show(reportsTab, 0); });
            b.addEventListener("click", function () { show(restrictedTab, 1); });

            show(reportsTab, 0);
        }
    });

    async function deletePost(post, card) {

        if (!window.confirm("Delete this post? This cannot be undone.")) return;

        const { data, error } = await supabaseClient
            .from("posts").delete().eq("id", post.id).select("id");

        if (error || !data || !data.length) {
            console.error("Delete post error:", error);
            toast("Could not delete this post");
            return;
        }

        card.remove();
        state.posts = state.posts.filter(function (p) { return p.id !== post.id; });
        if (!state.posts.length) showEmpty();
        toast("Post deleted");
    }

    /* ---------- comments ---------- */

    async function fetchComments(postId) {

        const rpc = await supabaseClient.rpc("community_comments", { p_post_id: postId });
        if (!rpc.error) return rpc.data || [];
        if (!missing(rpc.error)) throw rpc.error;

        const plain = await supabaseClient
            .from("post_comments")
            .select("id, post_id, user_id, content, created_at")
            .eq("post_id", postId)
            .order("created_at", { ascending: true });

        if (plain.error) throw plain.error;

        const rows = plain.data || [];
        await Promise.all(rows.map(async function (row) {
            const who = await nameFor(row.user_id);
            row.author_name = who.name;
            row.author_avatar = who.avatar;
            row.parent_id = null;
        }));
        return rows;
    }

    async function openComments(post, panel, onCountChange) {

        panel.replaceChildren(el("p", "oq-muted", "Loading comments..."));

        let replyTo = null;   // { id, name }

        const list = el("div", "ocm-comment-list");

        const replyChip = el("div", "ocm-reply-chip hidden");
        const replyText = el("span", "", "");
        const replyCancel = el("button", "ocm-link", "✕");
        replyCancel.type = "button";
        replyCancel.addEventListener("click", function () {
            replyTo = null;
            replyChip.classList.add("hidden");
        });
        replyChip.append(replyText, replyCancel);

        const form = el("form", "ocm-comment-form");
        form.appendChild(avatar(state.me && state.me.avatar, state.me && state.me.name, "ocm-avatar-sm"));

        const input = el("input", "ocm-comment-input");
        input.type = "text";
        input.placeholder = "Write a comment...";
        input.maxLength = 500;
        input.setAttribute("aria-label", "Write a comment");

        const send = el("button", "ocm-send", "Send");
        send.type = "submit";

        form.append(input, send);

        function commentRow(c, isReply) {

            const row = el("div", "ocm-comment" + (isReply ? " reply" : ""));
            row.appendChild(avatar(c.author_avatar, c.author_name, "ocm-avatar-sm"));

            const bubble = el("div", "ocm-bubble");
            const commentName = el("strong", "ocm-link", c.author_name || "OQAVIRA member");
            commentName.addEventListener("click", function () { openProfile(c.user_id, c.author_name); });
            bubble.appendChild(commentName);
            bubble.appendChild(el("p", "", c.content));

            const meta = el("div", "ocm-comment-meta");
            meta.appendChild(el("span", "", timeAgo(c.created_at)));

            if (state.me) {
                const reply = el("button", "ocm-link", "Reply");
                reply.type = "button";
                reply.addEventListener("click", function () {
                    replyTo = { id: c.parent_id || c.id, name: c.author_name || "this person" };
                    replyText.textContent = "Replying to " + replyTo.name;
                    replyChip.classList.remove("hidden");
                    input.focus();
                });
                meta.appendChild(reply);
            }

            if (state.me && state.me.id === c.user_id) {
                const remove = el("button", "ocm-link danger", "Delete");
                remove.type = "button";
                remove.addEventListener("click", async function () {
                    if (!window.confirm("Delete this comment?")) return;
                    const { data, error } = await supabaseClient
                        .from("post_comments").delete().eq("id", c.id).select("id");
                    if (error || !data || !data.length) {
                        toast("Could not delete the comment");
                        return;
                    }
                    onCountChange(-1);
                    draw();
                });
                meta.appendChild(remove);
            }

            bubble.appendChild(meta);
            row.appendChild(bubble);
            return row;
        }

        async function draw() {

            let rows;
            try {
                rows = await fetchComments(post.id);
            } catch (error) {
                console.error("Comments error:", error);
                list.replaceChildren(el("p", "oq-warn", "Could not load comments."));
                return;
            }

            list.replaceChildren();

            if (!rows.length) {
                list.appendChild(el("p", "oq-muted", "No comments yet. Start the conversation."));
                return;
            }

            const tops = rows.filter(function (c) { return !c.parent_id; });
            const known = new Set(rows.map(function (c) { return c.id; }));
            /* replies whose parent was deleted are shown as normal comments */
            rows.filter(function (c) { return c.parent_id && !known.has(c.parent_id); })
                .forEach(function (c) { tops.push(c); });

            tops.forEach(function (c) {
                list.appendChild(commentRow(c, false));
                rows.filter(function (r) { return r.parent_id === c.id; })
                    .forEach(function (r) { list.appendChild(commentRow(r, true)); });
            });
        }

        form.addEventListener("submit", async function (event) {

            event.preventDefault();

            const text = input.value.trim();
            if (!text) return;
            if (!state.me) { toast("Please log in"); return; }

            send.disabled = true;

            const row = { post_id: post.id, user_id: state.me.id, content: text };
            if (replyTo) row.parent_id = replyTo.id;

            let result = await supabaseClient.from("post_comments").insert(row);

            /* database without the reply column: post it as a normal comment */
            if (result.error && replyTo && missing(result.error)) {
                delete row.parent_id;
                row.content = "@" + replyTo.name + " " + text;
                result = await supabaseClient.from("post_comments").insert(row);
            }

            send.disabled = false;

            if (result.error) {
                console.error("Comment error:", result.error);
                toast(friendly(result.error, "Could not post your comment"));
                return;
            }

            input.value = "";
            replyTo = null;
            replyChip.classList.add("hidden");
            onCountChange(1);
            draw();
        });

        panel.replaceChildren(list, replyChip, form);
        draw();
    }

    /* ---------- composer (create + edit) ---------- */

    function compress(file) {

        return new Promise(function (resolve) {

            if (!file.type.startsWith("image/") || file.type === "image/gif") {
                resolve(file);
                return;
            }

            const url = URL.createObjectURL(file);
            const img = new Image();

            img.onload = function () {
                const scale = Math.min(1, 1280 / Math.max(img.width, img.height));
                const canvas = document.createElement("canvas");
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

                canvas.toBlob(function (blob) {
                    URL.revokeObjectURL(url);
                    resolve(blob && blob.size < file.size
                        ? new File([blob], "photo.jpg", { type: "image/jpeg" })
                        : file);
                }, "image/jpeg", 0.82);
            };

            img.onerror = function () {
                URL.revokeObjectURL(url);
                resolve(file);
            };

            img.src = url;
        });
    }

    let composerOpen = null;

    function closeComposer(fromHistory) {

        if (!composerOpen) return;

        composerOpen.overlay.remove();
        composerOpen.previews.forEach(function (u) { URL.revokeObjectURL(u); });
        composerOpen = null;
        lockScroll(false);

        if (!fromHistory && history.state && history.state.ocmComposer) history.back();
    }

    window.addEventListener("popstate", function () {
        if (composerOpen) closeComposer(true);
    });

    function openComposer(options) {

        if (!state.me) { toast("Please log in to post"); return; }
        if (composerOpen) return;

        const editing = options.edit || null;

        const draft = {
            text: editing ? (editing.content || "") : "",
            category: editing ? (editing.category || "") : "",
            colour: editing ? (editing.bg_color || "") : "",
            files: []
        };

        const overlay = el("div", "oq-screen ocm-composer");
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", editing ? "Edit post" : "Create post");

        /* top bar */
        const bar = el("header", "oq-screen-bar");
        const closeBtn = el("button", "oq-screen-back", "✕");
        closeBtn.type = "button";
        closeBtn.setAttribute("aria-label", "Close");
        closeBtn.addEventListener("click", function () { closeComposer(false); });
        const heading = el("div", "oq-screen-heading");
        heading.appendChild(el("h2", "", editing ? "Edit post" : "Create post"));
        bar.append(closeBtn, heading);

        /* body */
        const body = el("div", "oq-screen-body ocm-composer-body");

        const user = el("div", "ocm-composer-user");
        user.appendChild(avatar(state.me.avatar, state.me.name, "ocm-avatar-md"));
        const userText = el("div", "ocm-composer-who");
        userText.appendChild(el("strong", "", state.me.name));

        const tagSelect = document.createElement("select");
        tagSelect.className = "ocm-tag-select";
        tagSelect.setAttribute("aria-label", "Post tag");
        const none = el("option", "", "No tag");
        none.value = "";
        tagSelect.appendChild(none);
        CATEGORIES.forEach(function (name) {
            const option = el("option", "", name);
            option.value = name;
            tagSelect.appendChild(option);
        });
        tagSelect.value = draft.category;
        tagSelect.addEventListener("change", function () { draft.category = tagSelect.value; });
        if (state.basic) tagSelect.classList.add("hidden");
        userText.appendChild(tagSelect);
        user.appendChild(userText);

        const textarea = document.createElement("textarea");
        textarea.className = "ocm-textarea";
        textarea.rows = 6;
        textarea.maxLength = MAX_CHARS;
        textarea.placeholder = state.me.first
            ? "What's on your mind, " + state.me.first + "?" : "What's on your mind?";
        textarea.value = draft.text;

        const counter = el("div", "ocm-counter", "");

        /* colours */
        const colourBox = el("div", "ocm-colours");
        const swatches = [];

        function paintColour() {

            const picked = COLOURS.find(function (c) { return c.value === draft.colour; });
            const usable = picked && !draft.files.length;

            textarea.style.background = usable ? picked.value : "";
            textarea.style.color = usable ? picked.text : "";
            textarea.classList.toggle("coloured", !!usable);

            swatches.forEach(function (s) {
                s.button.classList.toggle("selected", s.value === draft.colour);
            });
        }

        const plain = el("button", "ocm-swatch plain", "Aa");
        plain.type = "button";
        plain.setAttribute("aria-label", "No colour");
        plain.addEventListener("click", function () { draft.colour = ""; paintColour(); });
        swatches.push({ button: plain, value: "" });
        colourBox.appendChild(plain);

        COLOURS.forEach(function (c) {
            const button = el("button", "ocm-swatch");
            button.type = "button";
            button.style.background = c.value;
            button.setAttribute("aria-label", c.name);
            button.addEventListener("click", function () {
                draft.colour = c.value;
                paintColour();
                refresh();
            });
            swatches.push({ button: button, value: c.value });
            colourBox.appendChild(button);
        });

        const colourNote = el("p", "oq-muted", "Colours work on short text posts without photos.");

        /* photos */
        const previewGrid = el("div", "ocm-previews");
        const photoNote = el("p", "oq-muted", "");

        const fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.multiple = true;
        fileInput.hidden = true;

        const addPhotos = el("button", "oq-btn ocm-add-photos", "📷 Add photos");
        addPhotos.type = "button";
        addPhotos.addEventListener("click", function () { fileInput.click(); });

        const previewUrls = [];

        function drawPreviews() {

            previewGrid.replaceChildren();

            draft.files.forEach(function (file, index) {
                const url = URL.createObjectURL(file);
                previewUrls.push(url);

                const cell = el("div", "ocm-preview");
                const img = document.createElement("img");
                img.src = url;
                img.alt = "Selected photo";

                const remove = el("button", "ocm-preview-x", "✕");
                remove.type = "button";
                remove.setAttribute("aria-label", "Remove photo");
                remove.addEventListener("click", function () {
                    draft.files.splice(index, 1);
                    drawPreviews();
                    paintColour();
                    refresh();
                });

                cell.append(img, remove);
                previewGrid.appendChild(cell);
            });

            photoNote.textContent = draft.files.length
                ? draft.files.length + " of " + MAX_PHOTOS + " photos"
                : "Up to " + MAX_PHOTOS + " photos.";
        }

        fileInput.addEventListener("change", function () {

            const chosen = Array.from(fileInput.files || []);
            fileInput.value = "";

            chosen.forEach(function (file) {
                if (draft.files.length >= MAX_PHOTOS) {
                    toast("You can add up to " + MAX_PHOTOS + " photos");
                    return;
                }
                if (!file.type.startsWith("image/")) {
                    toast("Only pictures can be added");
                    return;
                }
                if (file.size > 10 * 1024 * 1024) {
                    toast("A photo is too large (max 10MB)");
                    return;
                }
                draft.files.push(file);
            });

            drawPreviews();
            paintColour();
            refresh();
        });

        const status = el("p", "ocm-status", "");
        status.setAttribute("role", "status");
        status.setAttribute("aria-live", "polite");

        if (editing) {
            colourBox.classList.add("hidden");
            colourNote.classList.add("hidden");
            addPhotos.classList.add("hidden");
            photoNote.classList.add("hidden");
        }

        body.append(user, textarea, counter, colourBox, colourNote, previewGrid, photoNote, addPhotos, fileInput, status);

        const restricted = !!(state.status && state.status.banned);

        if (restricted) {
            status.textContent = "You have been restricted from posting in the community.";
        } else if (state.status && state.status.new_account) {
            body.insertBefore(el("p", "ocm-hint",
                "New accounts cannot post links or phone numbers for the first 3 days. Use the Message button to talk privately."),
                status);
        }

        /* pinned bottom bar */
        const footer = el("div", "ocm-composer-footer");
        const publish = el("button", "oq-btn oq-btn-gold oq-btn-wide ocm-publish",
            editing ? "Save changes" : "Publish post");
        publish.type = "button";
        footer.appendChild(publish);

        overlay.append(bar, body, footer);
        document.body.appendChild(overlay);
        lockScroll(true);

        composerOpen = { overlay: overlay, previews: previewUrls };

        try { history.pushState({ ocmComposer: 1 }, ""); } catch (error) { /* ignore */ }

        function ready() {
            return !restricted && (textarea.value.trim().length > 0 || draft.files.length > 0);
        }

        function refresh() {
            const length = textarea.value.length;
            counter.textContent = length > MAX_CHARS - 300 ? length + " / " + MAX_CHARS : "";
            publish.disabled = !ready();
        }

        textarea.addEventListener("input", function () { draft.text = textarea.value; refresh(); });

        drawPreviews();
        paintColour();
        refresh();

        if (options.photos) setTimeout(function () { fileInput.click(); }, 150);
        if (options.colour) colourBox.scrollIntoView({ block: "center" });
        if (!options.photos) textarea.focus();

        publish.addEventListener("click", async function () {

            if (!ready()) return;

            const text = textarea.value.trim();

            /* slow down spam */
            if (!editing) {
                let last = 0;
                try { last = Number(localStorage.getItem(COOLDOWN_KEY)) || 0; } catch (e) { /* ignore */ }
                const wait = COOLDOWN_MS - (Date.now() - last);
                if (wait > 0) {
                    status.textContent = "Please wait " + Math.ceil(wait / 1000) + " seconds before posting again.";
                    return;
                }
            }

            publish.disabled = true;
            status.textContent = editing ? "Saving..." : "Publishing...";

            try {

                if (editing) {
                    await saveEdit(editing, text, draft.category);
                } else {
                    await createPost(text, draft);
                    try { localStorage.setItem(COOLDOWN_KEY, String(Date.now())); } catch (e) { /* ignore */ }
                }

                closeComposer(false);
                toast(editing ? "Post updated" : "Your post is live");
                reloadFeed();

            } catch (error) {
                console.error("Publish error:", error);
                status.textContent = friendly(error);
                publish.disabled = false;
            }
        });
    }

    async function createPost(text, draft) {

        const user = state.me;
        const urls = [];

        for (let i = 0; i < draft.files.length; i++) {

            const file = await compress(draft.files[i]);
            const extension = file.type === "image/jpeg" ? "jpg"
                : (file.type.split("/")[1] || "jpg").replace("+xml", "");
            const path = user.id + "/" + Date.now() + "-" + i + "." + extension;

            const upload = await supabaseClient.storage
                .from(BUCKET).upload(path, file, { contentType: file.type });

            if (upload.error) throw upload.error;

            urls.push(supabaseClient.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
        }

        const fullRow = {
            user_id: user.id,
            content: text,
            image_url: urls[0] || null,
            image_urls: urls.length ? urls : null,
            category: draft.category || null,
            bg_color: !urls.length && text.length <= SHORT_POST && draft.colour ? draft.colour : null
        };

        if (state.group) fullRow.group_id = state.group.id;

        let result = await supabaseClient.from("posts").insert(fullRow);

        /* database without the new columns: save the basics (never into the main feed from a group) */
        if (result.error && missing(result.error) && !state.group) {
            result = await supabaseClient.from("posts").insert({
                user_id: user.id,
                content: text,
                image_url: urls[0] || null
            });
        }

        if (result.error) throw result.error;
    }

    async function saveEdit(post, text, category) {

        let result = await supabaseClient
            .from("posts")
            .update({ content: text, category: category || null })
            .eq("id", post.id)
            .select("id");

        if (result.error && missing(result.error)) {
            result = await supabaseClient
                .from("posts").update({ content: text }).eq("id", post.id).select("id");
        }

        if (result.error) throw result.error;
        if (!result.data || !result.data.length) throw new Error("You can only edit your own posts.");
    }

    /* =====================================================
       STORIES  (photo or text, gone after 24 hours)
       Needs oqavira-stories.sql
    ===================================================== */

    const STORY_MS = 5000;

    state.stories = [];      // [{ user_id, name, avatar, items: [story...] }]
    state.storiesOn = false;

    let storyView = null;    // the open viewer

    async function loadStories() {

        if (!ui.stories) return;

        let rows = [];

        try {
            const result = await supabaseClient.rpc("stories_feed");

            if (result.error) {
                state.storiesOn = false;
                ui.stories.classList.add("hidden");
                return;           // SQL not run yet: no stories bar
            }

            rows = result.data || [];

        } catch (error) {
            state.storiesOn = false;
            ui.stories.classList.add("hidden");
            return;
        }

        state.storiesOn = true;

        const byUser = {};
        const order = [];

        rows.forEach(function (row) {
            if (!byUser[row.user_id]) {
                byUser[row.user_id] = { user_id: row.user_id, name: row.author_name, avatar: row.author_avatar, items: [] };
                order.push(row.user_id);
            }
            byUser[row.user_id].items.push(row);
        });

        const meId = state.me && state.me.id;

        const people = order.map(function (id) { return byUser[id]; });

        function unseen(person) {
            return person.items.some(function (item) { return !item.viewed_by_me; });
        }

        function latest(person) {
            return person.items[person.items.length - 1].created_at;
        }

        state.stories = people.sort(function (a, b) {
            if (a.user_id === meId) return -1;
            if (b.user_id === meId) return 1;
            if (unseen(a) !== unseen(b)) return unseen(a) ? -1 : 1;
            return new Date(latest(b)) - new Date(latest(a));
        });

        paintStories();
    }

    function paintStories() {

        if (!ui.stories) return;

        ui.stories.replaceChildren();
        ui.stories.classList.toggle("hidden", !state.storiesOn || !!state.group);

        const add = el("button", "ocm-story-bubble", "");
        add.type = "button";
        const addCircle = el("span", "ocm-story-circle add", "");
        addCircle.appendChild(avatar(state.me && state.me.avatar, state.me && state.me.name, "ocm-avatar-md"));
        addCircle.appendChild(el("span", "ocm-story-plus", "＋"));
        add.append(addCircle, el("span", "ocm-story-name", "Add story"));
        add.addEventListener("click", openStoryComposer);
        ui.stories.appendChild(add);

        state.stories.forEach(function (person, index) {

            const mine = state.me && person.user_id === state.me.id;
            const fresh = person.items.some(function (item) { return !item.viewed_by_me; });

            const bubble = el("button", "ocm-story-bubble", "");
            bubble.type = "button";

            const circle = el("span", "ocm-story-circle" + (fresh ? " fresh" : " seen"), "");
            circle.appendChild(avatar(person.avatar, person.name, "ocm-avatar-md"));

            const first = String(person.name || "Member").split(" ")[0];
            bubble.append(circle, el("span", "ocm-story-name", mine ? "Your story" : first));
            bubble.addEventListener("click", function () { openStoryViewer(index); });

            ui.stories.appendChild(bubble);
        });
    }

    /* ---------- viewer ---------- */

    function closeStoryViewer(fromHistory) {

        if (!storyView) return;

        clearInterval(storyView.timer);
        storyView.overlay.remove();
        storyView = null;
        lockScroll(false);

        if (!fromHistory && history.state && history.state.ocmStory) history.back();

        paintStories();
    }

    window.addEventListener("popstate", function () {
        if (storyView) closeStoryViewer(true);
    });

    function openStoryViewer(personIndex) {

        if (storyView || !state.stories[personIndex]) return;

        const overlay = el("div", "ocm-story-viewer");
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", "Story");

        const view = { overlay: overlay, p: personIndex, i: 0, elapsed: 0, paused: false, timer: null };

        /* start at the first story that person has not seen */
        const items = state.stories[personIndex].items;
        const firstNew = items.findIndex(function (item) { return !item.viewed_by_me; });
        view.i = firstNew >= 0 ? firstNew : 0;

        storyView = view;

        document.body.appendChild(overlay);
        lockScroll(true);

        try { history.pushState({ ocmStory: 1 }, ""); } catch (error) { /* ignore */ }

        showStory(view);

        view.timer = setInterval(function () {
            if (view.paused || !storyView) return;
            view.elapsed += 50;
            if (view.fill) view.fill.style.width = Math.min(100, (view.elapsed / STORY_MS) * 100) + "%";
            if (view.elapsed >= STORY_MS) nextStory(view);
        }, 50);
    }

    function currentStory(view) {
        return state.stories[view.p].items[view.i];
    }

    function nextStory(view) {

        const person = state.stories[view.p];

        if (view.i < person.items.length - 1) {
            view.i += 1;
        } else if (view.p < state.stories.length - 1) {
            view.p += 1;
            view.i = 0;
        } else {
            closeStoryViewer(false);
            return;
        }

        showStory(view);
    }

    function prevStory(view) {

        if (view.i > 0) {
            view.i -= 1;
        } else if (view.p > 0) {
            view.p -= 1;
            view.i = 0;
        } else {
            view.elapsed = 0;
        }

        showStory(view);
    }

    function showStory(view) {

        const person = state.stories[view.p];
        const story = person.items[view.i];
        const mine = state.me && person.user_id === state.me.id;

        view.elapsed = 0;
        view.paused = false;
        view.overlay.replaceChildren();

        /* progress segments */
        const bars = el("div", "ocm-story-bars", "");
        person.items.forEach(function (item, index) {
            const track = el("span", "ocm-story-track", "");
            const fill = el("span", "ocm-story-fill", "");
            fill.style.width = index < view.i ? "100%" : "0%";
            if (index === view.i) view.fill = fill;
            track.appendChild(fill);
            bars.appendChild(track);
        });

        /* header */
        const head = el("div", "ocm-story-head", "");
        head.appendChild(avatar(person.avatar, person.name, "ocm-avatar-sm"));

        const who = el("div", "ocm-story-who", "");
        who.appendChild(el("strong", "", mine ? "Your story" : (person.name || "OQAVIRA member")));
        who.appendChild(el("small", "", timeAgo(story.created_at)));
        head.appendChild(who);

        if (mine || state.isAdmin) {
            const remove = el("button", "ocm-story-icon", "🗑");
            remove.type = "button";
            remove.setAttribute("aria-label", "Delete story");
            remove.addEventListener("click", function (event) {
                event.stopPropagation();
                deleteStory(view, story);
            });
            head.appendChild(remove);
        }

        if (!mine) {
            const flag = el("button", "ocm-story-icon", "🚩");
            flag.type = "button";
            flag.setAttribute("aria-label", "Report story");
            flag.addEventListener("click", function (event) {
                event.stopPropagation();
                view.paused = true;
                reportItem("story", story.id, function () { view.paused = false; });
            });
            head.appendChild(flag);
        }

        const close = el("button", "ocm-story-icon", "✕");
        close.type = "button";
        close.setAttribute("aria-label", "Close");
        close.addEventListener("click", function (event) { event.stopPropagation(); closeStoryViewer(false); });
        head.appendChild(close);

        /* the story itself */
        const stage = el("div", "ocm-story-stage" + (story.image_url ? "" : " text"), "");

        if (story.image_url) {
            const img = document.createElement("img");
            img.src = story.image_url;
            img.alt = "";
            stage.appendChild(img);
            if (story.caption) stage.appendChild(el("p", "ocm-story-caption", story.caption));
        } else {
            const colour = COLOURS.find(function (c) { return c.value === story.bg_color; });
            stage.style.background = story.bg_color || "#0b1f3a";
            stage.style.color = (colour && colour.text) || "#ffffff";
            stage.appendChild(el("p", "ocm-story-text", story.caption || ""));
        }

        /* tap left = back, tap right = next, hold = pause */
        const left = el("button", "ocm-story-zone left", "");
        const right = el("button", "ocm-story-zone right", "");
        left.type = right.type = "button";
        left.setAttribute("aria-label", "Previous");
        right.setAttribute("aria-label", "Next");
        left.addEventListener("click", function () { prevStory(view); });
        right.addEventListener("click", function () { nextStory(view); });

        [left, right].forEach(function (zone) {
            zone.addEventListener("pointerdown", function () { view.paused = true; });
            ["pointerup", "pointerleave", "pointercancel"].forEach(function (name) {
                zone.addEventListener(name, function () { view.paused = false; });
            });
        });

        view.overlay.append(stage, left, right, bars, head);

        if (mine) {
            const views = el("button", "ocm-story-views", "👁 " + (story.view_count || 0) + " " + (Number(story.view_count) === 1 ? "view" : "views"));
            views.type = "button";
            views.addEventListener("click", function (event) { event.stopPropagation(); showViewers(view, story); });
            view.overlay.appendChild(views);
        } else if (!story.viewed_by_me) {
            story.viewed_by_me = true;
            supabaseClient.rpc("story_view", { p_story_id: story.id }).then(function () {}, function () {});
        }
    }

    async function showViewers(view, story) {

        view.paused = true;

        const sheetOverlay = el("div", "ocm-sheet-overlay");
        const sheet = el("div", "ocm-sheet");
        sheet.appendChild(el("strong", "ocm-viewers-title", "Seen by"));

        const list = el("div", "ocm-viewers", "");
        list.appendChild(el("p", "oq-note", "Loading…"));
        sheet.appendChild(list);

        const done = el("button", "ocm-sheet-item cancel", "Close");
        done.type = "button";

        function finish() { sheetOverlay.remove(); view.paused = false; }

        done.addEventListener("click", finish);
        sheetOverlay.addEventListener("click", function (event) { if (event.target === sheetOverlay) finish(); });
        sheet.appendChild(done);
        sheetOverlay.appendChild(sheet);
        view.overlay.appendChild(sheetOverlay);

        const result = await supabaseClient.rpc("story_viewers", { p_story_id: story.id });

        list.replaceChildren();

        if (result.error || !(result.data || []).length) {
            list.appendChild(el("p", "oq-note", result.error ? "Could not load." : "No views yet."));
            return;
        }

        result.data.forEach(function (row) {
            const line = el("div", "ocm-viewer-row", "");
            line.append(el("strong", "", row.viewer_name), el("small", "", timeAgo(row.viewed_at)));
            list.appendChild(line);
        });
    }

    async function deleteStory(view, story) {

        view.paused = true;

        if (!window.confirm("Delete this story?")) { view.paused = false; return; }

        const result = await supabaseClient.rpc("story_delete", { p_story_id: story.id });

        if (result.error) { toast(friendly(result.error, "Could not delete")); view.paused = false; return; }

        toast("Story deleted");

        const person = state.stories[view.p];
        person.items.splice(view.i, 1);

        if (!person.items.length) {
            state.stories.splice(view.p, 1);
            closeStoryViewer(false);
            return;
        }

        if (view.i >= person.items.length) view.i = person.items.length - 1;
        showStory(view);
    }

    /* ---------- create ---------- */

    let storyComposer = null;

    function closeStoryComposer(fromHistory) {

        if (!storyComposer) return;

        if (storyComposer.preview) URL.revokeObjectURL(storyComposer.preview);
        storyComposer.overlay.remove();
        storyComposer = null;
        lockScroll(false);

        if (!fromHistory && history.state && history.state.ocmStoryNew) history.back();
    }

    window.addEventListener("popstate", function () {
        if (storyComposer) closeStoryComposer(true);
    });

    function openStoryComposer() {

        if (!state.me) { toast("Please log in to share a story"); return; }
        if (storyComposer) return;

        const draft = { mode: "photo", file: null, colour: COLOURS[0].value };

        const overlay = el("div", "oq-screen ocm-composer");
        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-label", "New story");

        const bar = el("header", "oq-screen-bar");
        const closeBtn = el("button", "oq-screen-back", "✕");
        closeBtn.type = "button";
        closeBtn.setAttribute("aria-label", "Close");
        closeBtn.addEventListener("click", function () { closeStoryComposer(false); });
        const heading = el("div", "oq-screen-heading");
        heading.append(el("h2", "", "New story"), el("small", "", "Disappears after 24 hours"));
        bar.append(closeBtn, heading);

        const body = el("div", "oq-screen-body ocm-composer-body");

        /* mode switch */
        const modes = el("div", "ocm-group-tabs", "");
        const photoTab = el("button", "ocm-group-tab active", "📷 Photo");
        const textTab = el("button", "ocm-group-tab", "Aa Text");
        photoTab.type = textTab.type = "button";
        modes.append(photoTab, textTab);

        /* photo mode */
        const photoBox = el("div", "ocm-story-photo", "");
        const preview = el("div", "ocm-story-preview", "");
        preview.appendChild(el("p", "oq-note", "Choose a photo for your story."));

        const fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.className = "hidden";

        const pick = el("button", "oq-btn oq-btn-wide", "📷 Choose or take a photo");
        pick.type = "button";
        pick.addEventListener("click", function () { fileInput.click(); });

        fileInput.addEventListener("change", function () {

            const file = fileInput.files && fileInput.files[0];
            if (!file) return;

            if (!file.type.startsWith("image/")) { status.textContent = "Please choose an image."; return; }

            if (storyComposer && storyComposer.preview) URL.revokeObjectURL(storyComposer.preview);

            draft.file = file;
            const url = URL.createObjectURL(file);
            if (storyComposer) storyComposer.preview = url;

            const img = document.createElement("img");
            img.src = url;
            img.alt = "Story preview";
            preview.replaceChildren(img);
            status.textContent = "";
            refresh();
        });

        photoBox.append(preview, pick, fileInput);

        /* text mode */
        const textBox = el("div", "ocm-story-textbox hidden", "");
        const bigText = document.createElement("textarea");
        bigText.className = "ocm-story-textarea";
        bigText.placeholder = "Type something…";
        bigText.maxLength = 150;
        bigText.rows = 5;

        const swatches = el("div", "ocm-colours", "");

        function paintText() {
            const colour = COLOURS.find(function (c) { return c.value === draft.colour; }) || COLOURS[0];
            bigText.style.background = colour.value;
            bigText.style.color = colour.text;
            swatches.querySelectorAll(".ocm-swatch").forEach(function (node) {
                node.classList.toggle("active", node.dataset.value === draft.colour);
            });
        }

        COLOURS.forEach(function (colour) {
            const swatch = el("button", "ocm-swatch", "");
            swatch.type = "button";
            swatch.dataset.value = colour.value;
            swatch.style.background = colour.value;
            swatch.setAttribute("aria-label", colour.name);
            swatch.addEventListener("click", function () { draft.colour = colour.value; paintText(); });
            swatches.appendChild(swatch);
        });

        textBox.append(bigText, swatches);

        /* caption (photo mode) */
        const caption = document.createElement("input");
        caption.type = "text";
        caption.className = "oq-find-input";
        caption.placeholder = "Add a caption (optional)";
        caption.maxLength = 150;

        const status = el("p", "ocm-status", "");

        function setMode(mode) {
            draft.mode = mode;
            photoTab.classList.toggle("active", mode === "photo");
            textTab.classList.toggle("active", mode === "text");
            photoBox.classList.toggle("hidden", mode !== "photo");
            caption.classList.toggle("hidden", mode !== "photo");
            textBox.classList.toggle("hidden", mode !== "text");
            refresh();
        }

        photoTab.addEventListener("click", function () { setMode("photo"); });
        textTab.addEventListener("click", function () { setMode("text"); });

        body.append(modes, photoBox, textBox, caption, status);

        const footer = el("div", "ocm-composer-footer");
        const share = el("button", "oq-btn oq-btn-gold oq-btn-wide ocm-publish", "Share story");
        share.type = "button";
        footer.appendChild(share);

        function ready() {
            return draft.mode === "photo" ? !!draft.file : bigText.value.trim().length > 0;
        }

        function refresh() { share.disabled = !ready(); }

        bigText.addEventListener("input", refresh);

        overlay.append(bar, body, footer);
        document.body.appendChild(overlay);
        lockScroll(true);

        storyComposer = { overlay: overlay, preview: null };

        try { history.pushState({ ocmStoryNew: 1 }, ""); } catch (error) { /* ignore */ }

        paintText();
        refresh();

        share.addEventListener("click", async function () {

            if (!ready()) return;

            share.disabled = true;
            status.textContent = "Sharing…";

            try {

                let imageUrl = null;
                let text = caption.value;
                let colour = null;

                if (draft.mode === "photo") {

                    const file = await compress(draft.file);
                    const type = String(file.type || "image/jpeg");
                    const extension = type.indexOf("png") >= 0 ? "png" : type.indexOf("webp") >= 0 ? "webp" : type.indexOf("gif") >= 0 ? "gif" : "jpg";
                    const path = state.me.id + "/story-" + Date.now() + "." + extension;

                    const upload = await supabaseClient.storage.from(BUCKET).upload(path, file, { contentType: type });
                    if (upload.error) throw upload.error;

                    imageUrl = supabaseClient.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;

                } else {
                    text = bigText.value;
                    colour = draft.colour;
                }

                const result = await supabaseClient.rpc("story_create", {
                    p_image_url: imageUrl, p_caption: text, p_bg_color: colour
                });

                if (result.error) throw result.error;

                closeStoryComposer(false);
                toast("Your story is live");
                loadStories();

            } catch (error) {
                console.error("Story error:", error);
                status.textContent = missing(error)
                    ? "Stories are not switched on yet. Run oqavira-stories.sql in Supabase."
                    : friendly(error);
                share.disabled = false;
            }
        });
    }

    /* ---------- open / close the page ---------- */

    let started = false;

    async function openPage() {

        document.body.classList.add("ocm-open");
        window.scrollTo({ top: 0 });

        if (!started) {
            buildPage();
            started = true;
        }

        state.group = pendingGroup;
        pendingGroup = null;
        state.search = pendingSearch;
        pendingSearch = "";
        state.category = "";
        resetChips();

        await loadMe();
        paintMe();
        paintGroupBar();
        paintSearchBar();
        reloadFeed();
        loadRoles();
        refreshGroup();
        loadStories();
    }

    /* ---------- groups ---------- */

    let pendingGroup = null;
    let pendingSearch = "";

    function paintSearchBar() {

        if (!ui.searchBar) return;

        ui.searchBar.replaceChildren();
        ui.searchBar.classList.toggle("hidden", !state.search);
        ui.chips.classList.toggle("hidden", !!state.search || state.basic);
        if (state.search) {
            ui.launcher.classList.add("hidden");
            ui.stories.classList.add("hidden");
        }

        if (!state.search) return;

        ui.searchBar.appendChild(el("span", "", "Posts matching "));
        ui.searchBar.appendChild(el("strong", "", state.search));
        const clear = el("button", "ocm-link", "✕ Clear");
        clear.type = "button";
        clear.addEventListener("click", function () {
            state.search = "";
            paintSearchBar();
            paintGroupBar();
            reloadFeed();
        });
        ui.searchBar.appendChild(clear);
    }

    function searchPosts(query) {

        const q = String(query || "").trim().slice(0, 40);
        if (q.length < 2) return;

        pendingSearch = q;

        if (section.classList.contains("hidden")) {
            const opener = document.getElementById("openCommunityBtn");
            if (opener) opener.click();
            return;
        }

        pendingSearch = "";
        state.search = q;
        state.group = null;
        state.category = "";
        resetChips();
        paintGroupBar();
        paintSearchBar();
        reloadFeed();
        window.scrollTo({ top: 0 });
    }

    function resetChips() {
        if (!ui.chips) return;
        ui.chips.querySelectorAll(".ocm-chip").forEach(function (chip, index) {
            chip.classList.toggle("active", index === 0);
        });
    }

    function paintGroupBar() {

        if (!ui.groupBar) return;

        const group = state.group;

        ui.groupBar.replaceChildren();
        ui.groupBar.classList.toggle("hidden", !group);
        if (ui.stories) ui.stories.classList.toggle("hidden", !!group || !state.storiesOn || !!state.search);

        if (!group) {
            ui.launcher.classList.toggle("hidden", !!state.search);
            paintMe();
            return;
        }

        const back = el("button", "ocm-group-back", "← All posts");
        back.type = "button";
        back.addEventListener("click", function () {
            state.group = null;
            state.category = "";
            resetChips();
            paintGroupBar();
            reloadFeed();
        });

        const info = el("div", "ocm-group-info", "");
        info.appendChild(el("strong", "", group.name));
        info.appendChild(el("small", "", (group.is_private ? "🔒 Private · " : "") + (group.member_count || 0) + (Number(group.member_count) === 1 ? " member" : " members")));
        if (group.description) info.appendChild(el("p", "", group.description));

        const actions = el("div", "ocm-group-actions", "");

        const mine = state.me && group.owner_id === state.me.id;

        if (!group.is_member && group.is_private && !state.isAdmin) {
            const ask = el("button", "oq-btn oq-btn-gold", group.request_pending ? "Request sent ✓" : "Request to join");
            ask.type = "button";
            ask.disabled = !!group.request_pending;
            ask.addEventListener("click", function () { groupAction("group_request_join", group, "Request sent. The owner will answer it."); });
            actions.appendChild(ask);
        } else if (!group.is_member) {
            const join = el("button", "oq-btn oq-btn-gold", "Join group");
            join.type = "button";
            join.addEventListener("click", function () { groupAction("group_join", group, "You joined " + group.name); });
            actions.appendChild(join);
        } else if (!mine) {
            const leave = el("button", "oq-btn", "Leave");
            leave.type = "button";
            leave.addEventListener("click", function () {
                if (window.confirm("Leave " + group.name + "?")) groupAction("group_leave", group, "You left " + group.name);
            });
            actions.appendChild(leave);
        }

        if (group.is_member || !group.is_private || state.isAdmin) {
            const people = el("button", "oq-btn", "👥 Members");
            people.type = "button";
            people.addEventListener("click", function () { memberGroup = group; T.open("groupmembers"); });
            actions.appendChild(people);
        }

        if (!mine) {
            const flagGroup = el("button", "oq-btn", "🚩 Report");
            flagGroup.type = "button";
            flagGroup.addEventListener("click", function () { reportItem("group", group.id); });
            actions.appendChild(flagGroup);
        }

        if (mine || state.isAdmin) {
            const remove = el("button", "oq-btn oq-btn-danger", "Delete group");
            remove.type = "button";
            remove.addEventListener("click", async function () {

                if (!window.confirm("Delete " + group.name + "?\n\nAll posts in this group will be deleted too. This cannot be undone.")) return;

                const result = await supabaseClient.rpc("group_delete", { p_group_id: group.id });

                if (result.error) { toast(friendly(result.error, "Could not delete the group")); return; }

                toast("Group deleted");
                state.group = null;
                paintGroupBar();
                reloadFeed();
            });
            actions.appendChild(remove);
        }

        ui.groupBar.append(back, info, actions);

        /* only members can post */
        ui.launcher.classList.toggle("hidden", !group.is_member);

        if (group.is_member && ui.prompt) ui.prompt.textContent = "Write something in " + group.name + "…";
    }

    async function refreshGroup() {

        if (!state.group) return;

        try {
            const result = await supabaseClient.rpc("group_get", { p_group_id: state.group.id });
            const row = Array.isArray(result.data) ? result.data[0] : result.data;

            if (row && state.group && row.id === state.group.id) {
                state.group = row;
                paintGroupBar();
            }
        } catch (error) { /* keep what we have */ }
    }

    async function groupAction(name, group, message) {

        const result = await supabaseClient.rpc(name, { p_group_id: group.id });

        if (result.error) { toast(friendly(result.error, "Could not do that")); return; }

        toast(message);
        refreshGroup();
    }

    function showGroup(group) {

        pendingGroup = group;

        const opener = document.getElementById("openCommunityBtn");

        if (section.classList.contains("hidden")) {
            if (opener) opener.click();
            return;
        }

        state.group = group;
        pendingGroup = null;
        state.search = "";
        state.category = "";
        resetChips();
        paintSearchBar();
        paintGroupBar();
        reloadFeed();
        refreshGroup();
        window.scrollTo({ top: 0 });
    }

    window.OqCommunity = { showGroup: showGroup, searchPosts: searchPosts };

    let memberGroup = null;

    T.register("groupmembers", {
        title: "Group members",
        tagline: "",
        open: function (body) {

            const group = memberGroup;
            if (!group) { body.replaceChildren(el("p", "oq-note", "Open a group first.")); return; }

            const mine = !!(state.me && group.owner_id === state.me.id);
            const canManage = mine || state.isAdmin;

            const requestsBox = el("div", "", "");
            const membersBox = el("div", "ocm-members", "");
            const privacyBox = el("div", "", "");

            function person(row, extra) {
                const line = el("div", "ocm-member-row", "");
                line.appendChild(avatar(row.avatar, row.name, "ocm-avatar-md"));
                const text = el("span", "ocm-member-text", "");
                text.appendChild(el("strong", "", row.name));
                if (row.role === "owner") text.appendChild(el("small", "", "Owner"));
                line.appendChild(text);
                if (extra) line.appendChild(extra);
                return line;
            }

            function openProfile(row) {
                if (typeof window.oqOpenProfile === "function") { T.close(); setTimeout(function () { window.oqOpenProfile(row.user_id, row.name); }, 120); }
            }

            async function loadRequests() {
                requestsBox.replaceChildren();
                if (!canManage || !group.is_private) return;
                const res = await supabaseClient.rpc("group_requests_list", { p_group_id: group.id });
                if (res.error || !(res.data || []).length) return;
                requestsBox.appendChild(el("h3", "ocm-members-h", "Requests to join (" + res.data.length + ")"));
                res.data.forEach(function (row) {
                    const box = el("span", "ocm-member-actions", "");
                    [["✓ Accept", true, "oq-btn oq-btn-gold"], ["✕", false, "oq-btn"]].forEach(function (b) {
                        const btn = el("button", b[2], b[0]);
                        btn.type = "button";
                        btn.addEventListener("click", async function () {
                            const r = await supabaseClient.rpc("group_request_decide", { p_group_id: group.id, p_user_id: row.user_id, p_approve: b[1] });
                            if (r.error) { toast(friendly(r.error, "Could not do that")); return; }
                            loadRequests(); loadMembers();
                        });
                        box.appendChild(btn);
                    });
                    requestsBox.appendChild(person({ user_id: row.user_id, name: row.name, avatar: row.avatar }, box));
                });
            }

            async function loadMembers() {
                membersBox.replaceChildren(el("p", "oq-note", "Loading…"));
                const res = await supabaseClient.rpc("group_members_list", { p_group_id: group.id });
                if (res.error) {
                    membersBox.replaceChildren(el("p", "oq-note", missing(res.error)
                        ? "Run oqavira-admin-tools.sql in Supabase to switch this on." : friendly(res.error, "Could not load members.")));
                    return;
                }
                membersBox.replaceChildren(el("h3", "ocm-members-h", "Members (" + res.data.length + ")"));
                res.data.forEach(function (row) {
                    let extra = null;
                    if (canManage && row.role !== "owner") {
                        extra = el("button", "oq-btn oq-btn-danger", "Remove");
                        extra.type = "button";
                        extra.addEventListener("click", async function () {
                            if (!window.confirm("Remove " + row.name + " from " + group.name + "?")) return;
                            const r = await supabaseClient.rpc("group_remove_member", { p_group_id: group.id, p_user_id: row.user_id });
                            if (r.error) { toast(friendly(r.error, "Could not remove")); return; }
                            toast(row.name + " was removed");
                            loadMembers();
                        });
                    }
                    const line = person(row, extra);
                    line.querySelector(".ocm-member-text").addEventListener("click", function () { openProfile(row); });
                    membersBox.appendChild(line);
                });
            }

            if (mine) {
                const label = el("label", "ocm-private-toggle", "");
                const box = document.createElement("input");
                box.type = "checkbox";
                box.checked = !!group.is_private;
                box.addEventListener("change", async function () {
                    const r = await supabaseClient.rpc("group_set_private", { p_group_id: group.id, p_private: box.checked });
                    if (r.error) { toast(friendly(r.error, "Could not change this")); box.checked = !box.checked; return; }
                    group.is_private = box.checked;
                    toast(box.checked ? "Group is now private" : "Group is now public");
                    loadRequests();
                });
                label.append(box, document.createTextNode(" 🔒 Private group (people must ask to join and you accept)"));
                privacyBox.appendChild(label);
            }

            body.replaceChildren(privacyBox, requestsBox, membersBox);
            loadRequests();
            loadMembers();
        }
    });

    const GROUP_TOPICS = ["Services", "Jobs", "Business", "Neighbourhood", "Learning", "Other"];

    T.register("groups", {
        title: "Groups",
        tagline: "Find your people",
        open: function (body) {

            let mineOnly = false;
            let timer = null;

            const tabs = el("div", "ocm-group-tabs", "");
            const discover = el("button", "ocm-group-tab active", "Discover");
            const mineTab = el("button", "ocm-group-tab", "My groups");
            discover.type = mineTab.type = "button";
            tabs.append(discover, mineTab);

            const search = document.createElement("input");
            search.type = "search";
            search.className = "oq-find-input";
            search.placeholder = "Search groups…";
            search.maxLength = 40;

            const create = el("button", "oq-btn oq-btn-gold oq-btn-wide ocm-group-create", "＋ Create a group");
            create.type = "button";

            const formBox = el("div", "ocm-group-form hidden", "");
            const list = el("div", "ocm-group-list", "");

            body.append(tabs, search, create, formBox, list);

            function setTab(mine) {
                mineOnly = mine;
                discover.classList.toggle("active", !mine);
                mineTab.classList.toggle("active", mine);
                draw();
            }

            discover.addEventListener("click", function () { setTab(false); });
            mineTab.addEventListener("click", function () { setTab(true); });

            search.addEventListener("input", function () {
                clearTimeout(timer);
                timer = setTimeout(draw, 350);
            });

            create.addEventListener("click", function () {
                formBox.classList.toggle("hidden");
                if (!formBox.classList.contains("hidden")) buildForm();
            });

            function buildForm() {

                formBox.replaceChildren();

                const name = document.createElement("input");
                name.className = "oq-find-input";
                name.placeholder = "Group name (e.g. Lagos Electricians)";
                name.maxLength = 50;

                const about = document.createElement("textarea");
                about.className = "oq-find-input";
                about.placeholder = "What is this group about?";
                about.rows = 3;
                about.maxLength = 300;

                const topic = document.createElement("select");
                topic.className = "oq-find-input";
                GROUP_TOPICS.forEach(function (t) {
                    const option = el("option", "", t);
                    option.value = t;
                    topic.appendChild(option);
                });

                const note = el("p", "oq-note", "You can create up to 3 groups. Be kind: admins can remove groups that break the rules.");
                const status = el("p", "ocm-status", "");

                const save = el("button", "oq-btn oq-btn-gold oq-btn-wide", "Create group");
                save.type = "button";
                save.addEventListener("click", async function () {

                    save.disabled = true;
                    status.textContent = "Creating…";

                    const result = await supabaseClient.rpc("group_create", {
                        p_name: name.value, p_description: about.value, p_category: topic.value
                    });

                    if (result.error) {
                        status.textContent = missing(result.error)
                            ? "Groups are not switched on yet. Run oqavira-groups.sql in Supabase."
                            : friendly(result.error, "Could not create the group.");
                        save.disabled = false;
                        return;
                    }

                    T.close();
                    toast("Group created");

                    showGroup({
                        id: result.data, name: name.value.trim(), description: about.value.trim(),
                        owner_id: state.me ? state.me.id : null, member_count: 1, is_member: true
                    });
                });

                formBox.append(name, about, topic, note, status, save);
                name.focus();
            }

            async function draw() {

                list.replaceChildren(el("p", "oq-note", "Loading…"));

                const result = await supabaseClient.rpc("groups_list", {
                    p_search: search.value.trim().slice(0, 40) || null,
                    p_mine: mineOnly
                });

                if (result.error) {
                    list.replaceChildren(el("p", "oq-note", missing(result.error)
                        ? "Groups are not switched on yet. Run oqavira-groups.sql in Supabase."
                        : friendly(result.error, "Could not load groups.")));
                    return;
                }

                const rows = result.data || [];

                if (!rows.length) {
                    list.replaceChildren(el("p", "oq-note", mineOnly
                        ? "You have not joined any group yet."
                        : "No groups found. Why not create the first one?"));
                    return;
                }

                list.replaceChildren();

                rows.forEach(function (group) {

                    const card = el("div", "ocm-group-card", "");

                    const open = el("button", "ocm-group-open", "");
                    open.type = "button";
                    open.appendChild(el("strong", "", (group.is_private ? "🔒 " : "") + group.name));
                    open.appendChild(el("small", "", [group.category, group.member_count + (Number(group.member_count) === 1 ? " member" : " members")].filter(Boolean).join(" · ")));
                    if (group.description) open.appendChild(el("span", "ocm-group-desc", group.description));
                    open.addEventListener("click", function () { T.close(); showGroup(group); });

                    card.appendChild(open);

                    if (!group.is_member) {
                        const join = el("button", "oq-btn oq-btn-gold",
                            group.is_private ? (group.request_pending ? "Requested ✓" : "Request") : "Join");
                        join.type = "button";
                        join.disabled = !!group.request_pending;
                        join.addEventListener("click", async function () {
                            join.disabled = true;
                            const res = await supabaseClient.rpc(group.is_private ? "group_request_join" : "group_join", { p_group_id: group.id });
                            if (res.error) { toast(friendly(res.error, "Could not join")); join.disabled = false; return; }
                            toast(group.is_private ? "Request sent" : "You joined " + group.name);
                            draw();
                        });
                        card.appendChild(join);
                    } else {
                        card.appendChild(el("span", "ocm-group-joined", "✓ Joined"));
                    }

                    list.appendChild(card);
                });
            }

            draw();
        }
    });

    /* admin? restricted? new account? (all optional: the page works without them) */
    async function loadRoles() {

        state.isAdmin = false;
        state.status = null;

        try {
            const admin = await supabaseClient.rpc("is_admin");
            state.isAdmin = admin.data === true;
        } catch (error) { /* not an admin */ }

        try {
            const status = await supabaseClient.rpc("community_my_status");
            if (!status.error) state.status = status.data;
        } catch (error) { /* SQL not run yet */ }

        if (ui.modBtn) ui.modBtn.classList.toggle("hidden", !state.isAdmin);
        paintGroupBar();
    }

    function closePage() {

        section.classList.add("hidden");
        document.body.classList.remove("ocm-open");

        const grid = document.querySelector("#dashboard .dashboard-grid");
        const welcome = document.querySelector("#dashboard .dashboard-welcome");
        if (grid) grid.classList.remove("hidden");
        if (welcome) welcome.classList.remove("hidden");
    }

    /* the old page code unhides the section; we load the new feed after it */
    const opener = document.getElementById("openCommunityBtn");
    if (opener) opener.addEventListener("click", openPage);

    /* keep the body flag right if another part of the app hides the page */
    new MutationObserver(function () {
        if (section.classList.contains("hidden")) {
            document.body.classList.remove("ocm-open");
        }
    }).observe(section, { attributes: true, attributeFilter: ["class"] });

})();

;
/* =====================================================
   OQAVIRA JOB READY KIT
   CV builder, cover letter, interview tips, job tracker.
   Everything is stored on the user's own device.
===================================================== */

(function () {

    const T = window.OqTools;
    if (!T) return;

    const el = T.el;
    const esc = T.esc;
    const field = T.field;

    const CV_KEY = "oq_cv_v1";
    const COVER_KEY = "oq_cover_v1";
    const TRACKER_KEY = "oq_tracker_v1";

    const STATUSES = ["Saved", "Applied", "Interview", "Offer", "Not selected"];

    function blankCv() {
        return {
            name: "", title: "", phone: "", email: "", location: "",
            summary: "", skills: "",
            experience: [{ role: "", company: "", period: "", details: "" }],
            education: [{ school: "", course: "", period: "" }],
            referees: ""
        };
    }

    function loadCv() {
        const saved = T.store(CV_KEY, null);
        const base = blankCv();
        if (!saved || typeof saved !== "object") return base;

        return Object.assign(base, saved, {
            experience: Array.isArray(saved.experience) && saved.experience.length
                ? saved.experience : base.experience,
            education: Array.isArray(saved.education) && saved.education.length
                ? saved.education : base.education
        });
    }

    /* ---------- CV document ---------- */

    function lines(text) {
        return String(text || "")
            .split(/\r?\n/)
            .map(function (line) { return line.replace(/^[-•*\s]+/, "").trim(); })
            .filter(Boolean);
    }

    function cvHtml(cv) {

        const NAVY = "#0b1f3a";
        const GOLD = "#d4a017";

        const heading = function (text) {
            return "<h3 style=\"margin:18px 0 8px;padding-bottom:4px;font-size:13px;" +
                "letter-spacing:1.5px;color:" + NAVY + ";border-bottom:2px solid " + GOLD + "\">" +
                esc(text) + "</h3>";
        };

        const contact = [cv.phone, cv.email, cv.location]
            .filter(Boolean).map(esc).join(" &nbsp;•&nbsp; ");

        let html = "<div style=\"font-family:Arial,Helvetica,sans-serif;color:#18263a\">";

        html += "<div style=\"border-bottom:4px solid " + GOLD + ";padding-bottom:12px\">" +
            "<h1 style=\"font-size:26px;color:" + NAVY + ";margin:0\">" +
            esc(cv.name || "Your Name") + "</h1>" +
            (cv.title ? "<p style=\"font-size:15px;font-weight:bold;margin:4px 0;color:#475569\">" +
                esc(cv.title) + "</p>" : "") +
            (contact ? "<p style=\"font-size:12px;margin:4px 0 0\">" + contact + "</p>" : "") +
            "</div>";

        if (cv.summary.trim()) {
            html += heading("PROFILE") +
                "<p style=\"margin:0;font-size:13px\">" +
                esc(cv.summary.trim()).replace(/\n/g, "<br>") + "</p>";
        }

        const skills = String(cv.skills || "").split(",")
            .map(function (item) { return item.trim(); }).filter(Boolean);

        if (skills.length) {
            html += heading("SKILLS") +
                "<p style=\"margin:0;font-size:13px\">" +
                skills.map(esc).join(" &nbsp;•&nbsp; ") + "</p>";
        }

        const jobs = cv.experience.filter(function (item) {
            return item.role || item.company || item.details;
        });

        if (jobs.length) {
            html += heading("WORK EXPERIENCE");
            jobs.forEach(function (item) {
                html += "<div style=\"margin-bottom:10px\">" +
                    "<p style=\"margin:0;font-size:13px\"><strong>" + esc(item.role || "") + "</strong>" +
                    (item.company ? " — " + esc(item.company) : "") + "</p>" +
                    (item.period ? "<p style=\"margin:0;font-size:12px;color:#64748b\">" +
                        esc(item.period) + "</p>" : "");

                const points = lines(item.details);
                if (points.length) {
                    html += "<ul style=\"margin:4px 0 0;padding-left:18px;font-size:13px\">" +
                        points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") +
                        "</ul>";
                }
                html += "</div>";
            });
        }

        const schools = cv.education.filter(function (item) {
            return item.school || item.course;
        });

        if (schools.length) {
            html += heading("EDUCATION AND TRAINING");
            schools.forEach(function (item) {
                html += "<div style=\"margin-bottom:8px\">" +
                    "<p style=\"margin:0;font-size:13px\"><strong>" + esc(item.course || "") + "</strong>" +
                    (item.school ? " — " + esc(item.school) : "") + "</p>" +
                    (item.period ? "<p style=\"margin:0;font-size:12px;color:#64748b\">" +
                        esc(item.period) + "</p>" : "") +
                    "</div>";
            });
        }

        if (cv.referees.trim()) {
            html += heading("REFEREES") +
                "<p style=\"margin:0;font-size:13px\">" +
                esc(cv.referees.trim()).replace(/\n/g, "<br>") + "</p>";
        }

        return html + "</div>";
    }

    /* ---------- CV tab ---------- */

    function renderCv(panel) {

        const cv = loadCv();
        const preview = el("div", "oq-preview");

        function changed() {
            T.save(CV_KEY, cv);
            preview.innerHTML = cvHtml(cv);
        }

        function text(key, label, options) {
            return field(label, cv[key], function (value) {
                cv[key] = value;
                changed();
            }, options);
        }

        /* details */
        const details = el("section", "oq-block");
        details.appendChild(el("h3", "", "Your details"));
        details.append(
            text("name", "Full name", { placeholder: "e.g. Amina Bello" }),
            text("title", "Job title or trade", { placeholder: "e.g. Electrician, Sales Assistant" })
        );

        const contactRow = el("div", "oq-grid-2");
        contactRow.append(
            text("phone", "Phone number", { type: "tel", placeholder: "0803 000 0000" }),
            text("email", "Email address", { type: "email", placeholder: "you@example.com" })
        );
        details.append(contactRow, text("location", "Location", { placeholder: "e.g. Ikeja, Lagos" }));

        /* about */
        const about = el("section", "oq-block");
        about.appendChild(el("h3", "", "About you"));
        about.append(
            text("summary", "Short profile", {
                multiline: true, rows: 4, maxLength: 600,
                placeholder: "2 to 3 lines about your experience and the work you want to do."
            }),
            text("skills", "Skills (separate with commas)", {
                placeholder: "e.g. Wiring, Customer service, Teamwork"
            })
        );

        /* experience */
        const experience = el("section", "oq-block");
        experience.appendChild(el("h3", "", "Work experience"));
        const expList = el("div");
        const addExp = el("button", "oq-btn", "+ Add another job");
        addExp.type = "button";

        function drawExperience() {
            expList.replaceChildren();

            cv.experience.forEach(function (item, index) {

                const box = el("div", "oq-item-box");
                const row = el("div", "oq-grid-2");
                row.append(
                    field("Job title", item.role, function (v) { item.role = v; changed(); },
                        { placeholder: "e.g. Site Electrician" }),
                    field("Company", item.company, function (v) { item.company = v; changed(); },
                        { placeholder: "e.g. Bright Homes Ltd" })
                );

                box.append(
                    row,
                    field("When (e.g. 2022 - 2024)", item.period, function (v) { item.period = v; changed(); }),
                    field("What you did (one point per line)", item.details,
                        function (v) { item.details = v; changed(); },
                        { multiline: true, rows: 3, placeholder: "Installed wiring in new homes\nTrained 2 new workers" })
                );

                if (cv.experience.length > 1) {
                    const remove = el("button", "oq-btn oq-btn-danger", "Remove this job");
                    remove.type = "button";
                    remove.addEventListener("click", function () {
                        cv.experience.splice(index, 1);
                        drawExperience();
                        changed();
                    });
                    box.appendChild(remove);
                }

                expList.appendChild(box);
            });
        }

        addExp.addEventListener("click", function () {
            cv.experience.push({ role: "", company: "", period: "", details: "" });
            drawExperience();
            changed();
        });

        drawExperience();
        experience.append(expList, addExp);

        /* education */
        const education = el("section", "oq-block");
        education.appendChild(el("h3", "", "Education and training"));
        const eduList = el("div");
        const addEdu = el("button", "oq-btn", "+ Add another");
        addEdu.type = "button";

        function drawEducation() {
            eduList.replaceChildren();

            cv.education.forEach(function (item, index) {

                const box = el("div", "oq-item-box");
                const row = el("div", "oq-grid-2");
                row.append(
                    field("Course or certificate", item.course, function (v) { item.course = v; changed(); },
                        { placeholder: "e.g. National Diploma, Electrical Installation" }),
                    field("School or centre", item.school, function (v) { item.school = v; changed(); })
                );

                box.append(row,
                    field("When (e.g. 2018 - 2021)", item.period, function (v) { item.period = v; changed(); }));

                if (cv.education.length > 1) {
                    const remove = el("button", "oq-btn oq-btn-danger", "Remove");
                    remove.type = "button";
                    remove.addEventListener("click", function () {
                        cv.education.splice(index, 1);
                        drawEducation();
                        changed();
                    });
                    box.appendChild(remove);
                }

                eduList.appendChild(box);
            });
        }

        addEdu.addEventListener("click", function () {
            cv.education.push({ school: "", course: "", period: "" });
            drawEducation();
            changed();
        });

        drawEducation();
        education.append(eduList, addEdu);

        /* referees */
        const referees = el("section", "oq-block");
        referees.appendChild(el("h3", "", "Referees (optional)"));
        referees.appendChild(text("referees", "Name, role and phone number", {
            multiline: true, rows: 3, placeholder: "Available on request"
        }));

        /* preview */
        const previewBlock = el("section", "oq-block");
        previewBlock.appendChild(el("h3", "", "Your CV"));
        previewBlock.appendChild(preview);

        const row = el("div", "oq-row");
        const download = el("button", "oq-btn oq-btn-gold", "Download as PDF");
        download.type = "button";
        download.addEventListener("click", function () {
            T.printHtml((cv.name || "My") + " - CV", cvHtml(cv));
            T.toast("Choose \"Save as PDF\" in the print window");
        });

        const clear = el("button", "oq-btn oq-btn-danger", "Clear everything");
        clear.type = "button";
        clear.addEventListener("click", function () {
            if (!window.confirm("Clear your whole CV?")) return;
            T.save(CV_KEY, blankCv());
            renderCv(panel);
        });

        row.append(download, clear);
        previewBlock.appendChild(row);
        previewBlock.appendChild(el("p", "oq-note", "Saved on this device as you type."));

        panel.replaceChildren(details, about, experience, education, referees, previewBlock);
        preview.innerHTML = cvHtml(cv);
    }

    /* ---------- cover letter tab ---------- */

    function joinList(items) {
        if (items.length <= 1) return items.join("");
        return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
    }

    function buildLetter(c, cv) {

        const role = c.role || "the advertised position";
        const company = c.company || "your company";

        const strengths = String(c.strengths || "").split(",")
            .map(function (item) { return item.trim(); }).filter(Boolean);

        const parts = [];

        parts.push(c.manager ? "Dear " + c.manager + "," : "Dear Hiring Manager,");

        parts.push("I am writing to apply for the position of " + role + " at " + company + "." +
            (cv.title ? " I work as a " + cv.title + "." : ""));

        if (cv.summary.trim()) parts.push(cv.summary.trim());

        if (strengths.length) {
            parts.push("My main strengths are " + joinList(strengths) +
                ", and I would bring them to this role.");
        }

        if (c.why.trim()) {
            parts.push("I am interested in " + company + " because " +
                c.why.trim().replace(/[.\s]+$/, "") + ".");
        }

        parts.push("Thank you for considering my application. I would welcome the chance to " +
            "discuss how I can contribute, and I am available for an interview at your convenience.");

        parts.push(["Yours sincerely,", cv.name, cv.phone, cv.email]
            .filter(Boolean).join("\n"));

        return parts.join("\n\n");
    }

    function renderCover(panel) {

        const cv = loadCv();
        const c = Object.assign(
            { company: "", role: "", manager: "", strengths: "", why: "", letter: "" },
            T.store(COVER_KEY, {})
        );

        function persist() { T.save(COVER_KEY, c); }

        const form = el("section", "oq-block");
        form.appendChild(el("h3", "", "About the job"));

        const row = el("div", "oq-grid-2");
        row.append(
            field("Company", c.company, function (v) { c.company = v; persist(); },
                { placeholder: "e.g. Bright Homes Ltd" }),
            field("Job you are applying for", c.role, function (v) { c.role = v; persist(); },
                { placeholder: "e.g. Site Electrician" })
        );

        form.append(
            row,
            field("Name of the hiring manager (optional)", c.manager, function (v) { c.manager = v; persist(); },
                { placeholder: "e.g. Mr. Okafor" }),
            field("Your strengths (separate with commas)", c.strengths, function (v) { c.strengths = v; persist(); },
                { placeholder: "e.g. punctuality, safe work, honesty" }),
            field("Why do you want this job? (optional)", c.why, function (v) { c.why = v; persist(); },
                { multiline: true, rows: 3, placeholder: "e.g. it is close to my home and uses my wiring skills" })
        );

        if (!cv.name) {
            form.appendChild(el("p", "oq-warn",
                "Tip: fill in your details on the CV tab first so your name and contact appear in the letter."));
        }

        const letterBlock = el("section", "oq-block");
        letterBlock.appendChild(el("h3", "", "Your cover letter"));

        const letter = el("textarea", "oq-input");
        letter.rows = 16;
        letter.value = c.letter || "";
        letter.placeholder = "Tap \"Write my letter\" to create a first draft, then edit it.";
        letter.addEventListener("input", function () { c.letter = letter.value; persist(); });

        const actions = el("div", "oq-row");

        const write = el("button", "oq-btn oq-btn-gold", "Write my letter");
        write.type = "button";
        write.addEventListener("click", function () {
            if (letter.value.trim() && !window.confirm("Replace the letter you have now?")) return;
            letter.value = buildLetter(c, loadCv());
            c.letter = letter.value;
            persist();
        });

        const copy = el("button", "oq-btn", "Copy");
        copy.type = "button";
        copy.addEventListener("click", async function () {
            if (!letter.value.trim()) { T.toast("Write your letter first"); return; }
            const ok = window.OqShare ? await window.OqShare.copy(letter.value) : false;
            T.toast(ok ? "Letter copied" : "Could not copy");
        });

        const pdf = el("button", "oq-btn", "Download as PDF");
        pdf.type = "button";
        pdf.addEventListener("click", function () {
            if (!letter.value.trim()) { T.toast("Write your letter first"); return; }
            const html = "<div style=\"font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.7\">" +
                letter.value.split(/\n{2,}/).map(function (block) {
                    return "<p style=\"margin:0 0 14px\">" + esc(block).replace(/\n/g, "<br>") + "</p>";
                }).join("") + "</div>";
            T.printHtml("Cover letter", html);
            T.toast("Choose \"Save as PDF\" in the print window");
        });

        actions.append(write, copy, pdf);
        letterBlock.append(letter, actions);

        panel.replaceChildren(form, letterBlock);
    }

    /* ---------- interview tips tab ---------- */

    const TIPS = [
        {
            title: "Before the interview",
            items: [
                "Find out what the company does and what the job needs. Read the job advert again.",
                "Know exactly where the interview is and how long the journey takes. Plan to arrive 15 minutes early.",
                "Prepare your CV, ID and any certificates in a clean folder.",
                "Charge your phone and keep it on silent."
            ]
        },
        {
            title: "On the day",
            items: [
                "Dress neatly for the kind of job. Clean and tidy is always right.",
                "Greet everyone politely, from the security person to the manager.",
                "Sit up, look at the person speaking and listen to the whole question.",
                "It is fine to pause for a moment before you answer."
            ]
        },
        {
            title: "Common questions and simple answers",
            items: [
                "\"Tell me about yourself.\" Give 3 or 4 sentences: who you are, your experience, and why you want this job.",
                "\"Why do you want to work here?\" Say something true about the company, then link it to your skills.",
                "\"What are your strengths?\" Choose 2 or 3 that fit the job and give a short real example for each.",
                "\"What is your weakness?\" Name something small you are improving, and what you do about it.",
                "\"Tell me about a time you solved a problem.\" Say what the problem was, what you did, and the result.",
                "\"Do you have any questions for us?\" Ask about training, working hours or what a good first month looks like."
            ]
        },
        {
            title: "Stay safe from job scams",
            items: [
                "A real employer will not ask you to pay to get a job, an interview or a uniform.",
                "Check that the company exists. Search its name and look for a real office or website.",
                "Never share your ATM PIN, OTP or BVN for a job application.",
                "Go to interviews at an office or public place. Tell a family member or friend where you are going.",
                "Be careful if the offer looks too good, or if the person only wants to chat on a private number."
            ]
        },
        {
            title: "After the interview",
            items: [
                "Send a short thank-you message the same day. Example: \"Thank you for your time today. I enjoyed learning about the role and I am keen to join your team.\"",
                "If you hear nothing after a week, send one polite follow-up message.",
                "Add the job to your Tracker so you remember what to follow up on."
            ]
        }
    ];

    function renderTips(panel) {

        panel.replaceChildren();

        TIPS.forEach(function (section, index) {

            const box = document.createElement("details");
            box.className = "oq-tip";
            if (index === 0) box.open = true;

            box.appendChild(el("summary", "", section.title));

            const body = el("div", "oq-tip-body");
            const list = document.createElement("ul");
            section.items.forEach(function (text) {
                list.appendChild(el("li", "", text));
            });
            body.appendChild(list);
            box.appendChild(body);

            panel.appendChild(box);
        });
    }

    /* ---------- tracker tab ---------- */

    function today() {
        return new Date().toISOString().slice(0, 10);
    }

    function renderTracker(panel) {

        let entries = T.store(TRACKER_KEY, []);
        if (!Array.isArray(entries)) entries = [];

        const draft = { title: "", company: "", status: "Applied", date: today(), notes: "" };

        const form = el("section", "oq-block");
        form.appendChild(el("h3", "", "Add a job"));

        const row = el("div", "oq-grid-2");
        row.append(
            field("Job title", draft.title, function (v) { draft.title = v; }, { placeholder: "e.g. Cashier" }),
            field("Company", draft.company, function (v) { draft.company = v; })
        );

        const row2 = el("div", "oq-grid-2");
        const statusField = field("Status", draft.status, function (v) { draft.status = v; },
            { select: STATUSES });
        statusField.control.value = draft.status;
        row2.append(
            statusField,
            field("Date", draft.date, function (v) { draft.date = v; }, { type: "date" })
        );

        const notes = field("Notes (optional)", "", function (v) { draft.notes = v; },
            { multiline: true, rows: 2, placeholder: "e.g. call Mr. Musa on Monday" });

        const add = el("button", "oq-btn oq-btn-gold oq-btn-wide", "Add to my tracker");
        add.type = "button";

        form.append(row, row2, notes, add);

        const listBlock = el("section", "oq-block");

        function persist() { T.save(TRACKER_KEY, entries); }

        function drawList() {

            listBlock.replaceChildren();
            listBlock.appendChild(el("h3", "", "My applications (" + entries.length + ")"));

            if (!entries.length) {
                listBlock.appendChild(el("p", "oq-muted",
                    "Nothing here yet. Add jobs you apply for and update them as you hear back."));
                return;
            }

            const counts = el("div", "oq-chips");
            STATUSES.forEach(function (name) {
                const n = entries.filter(function (e) { return e.status === name; }).length;
                if (n) counts.appendChild(el("span", "oq-pill", name + ": " + n));
            });
            listBlock.appendChild(counts);

            entries.forEach(function (entry) {

                const card = el("article", "oq-saved-card");
                const top = el("div", "oq-saved-top");
                top.append(el("strong", "", entry.title || "Job"));
                card.appendChild(top);

                const meta = [entry.company, entry.date].filter(Boolean).join(" · ");
                if (meta) card.appendChild(el("p", "oq-muted", meta));
                if (entry.notes) card.appendChild(el("p", "", entry.notes));

                const controls = el("div", "oq-row");

                const select = el("select", "oq-status");
                STATUSES.forEach(function (name) {
                    const option = el("option", "", name);
                    option.value = name;
                    select.appendChild(option);
                });
                select.value = entry.status;
                select.setAttribute("aria-label", "Status");
                select.addEventListener("change", function () {
                    entry.status = select.value;
                    persist();
                    drawList();
                });

                const remove = el("button", "oq-btn oq-btn-danger", "Delete");
                remove.type = "button";
                remove.addEventListener("click", function () {
                    entries = entries.filter(function (e) { return e.id !== entry.id; });
                    persist();
                    drawList();
                });

                controls.append(select, remove);
                card.appendChild(controls);
                listBlock.appendChild(card);
            });
        }

        add.addEventListener("click", function () {

            if (!draft.title.trim()) {
                T.toast("Please enter the job title");
                return;
            }

            entries.unshift({
                id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
                title: draft.title.trim(),
                company: draft.company.trim(),
                status: draft.status,
                date: draft.date,
                notes: draft.notes.trim()
            });

            persist();
            renderTracker(panel);
            T.toast("Added to your tracker");
        });

        drawList();
        panel.replaceChildren(form, listBlock);
    }

    /* ---------- screen ---------- */

    const TABS = [
        { id: "cv", label: "CV", render: renderCv },
        { id: "cover", label: "Cover letter", render: renderCover },
        { id: "tips", label: "Interview tips", render: renderTips },
        { id: "tracker", label: "My applications", render: renderTracker }
    ];

    T.register("career", {
        title: "Job Ready Kit",
        tagline: "CV, cover letter, interview tips and tracker",
        open: function (body, options) {

            const tabs = el("div", "oq-tabs");
            tabs.setAttribute("role", "tablist");
            const panel = el("div");

            function show(id) {
                const tab = TABS.find(function (t) { return t.id === id; }) || TABS[0];

                tabs.querySelectorAll(".oq-tab").forEach(function (button) {
                    const active = button.dataset.tab === tab.id;
                    button.classList.toggle("active", active);
                    button.setAttribute("aria-selected", String(active));
                });

                tab.render(panel);
                body.scrollTop = 0;
            }

            TABS.forEach(function (tab) {
                const button = el("button", "oq-tab", tab.label);
                button.type = "button";
                button.dataset.tab = tab.id;
                button.setAttribute("role", "tab");
                button.addEventListener("click", function () { show(tab.id); });
                tabs.appendChild(button);
            });

            body.append(tabs, panel);
            show(options && options.tab);
        }
    });

})();

;
/* =====================================================
   OQAVIRA INVOICE MAKER
   Invoices and quotes for service providers and
   small businesses. Stored on the user's own device.
===================================================== */

(function () {

    const T = window.OqTools;
    if (!T) return;

    const el = T.el;
    const esc = T.esc;
    const field = T.field;
    const money = T.money;

    const PROFILE_KEY = "oq_invoice_profile_v1";
    const HISTORY_KEY = "oq_invoices_v1";
    const COUNTER_KEY = "oq_invoice_counter_v1";
    const MAX_HISTORY = 40;

    const TYPES = ["Invoice", "Quote"];
    const PREFIX = { Invoice: "INV", Quote: "QUO" };

    function today() {
        return new Date().toISOString().slice(0, 10);
    }

    function newId() {
        return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    }

    function pad(n) {
        return String(n).padStart(4, "0");
    }

    function peekNumber(type) {
        const counters = T.store(COUNTER_KEY, {});
        return PREFIX[type] + "-" + pad((counters[type] || 0) + 1);
    }

    function bumpCounter(type) {
        const counters = T.store(COUNTER_KEY, {});
        counters[type] = (counters[type] || 0) + 1;
        T.save(COUNTER_KEY, counters);
    }

    function blankDoc(type) {
        return {
            id: newId(),
            type: type,
            number: peekNumber(type),
            date: today(),
            client: "",
            clientPhone: "",
            items: [{ desc: "", qty: 1, price: "" }],
            discount: "",
            notes: ""
        };
    }

    function getHistory() {
        const list = T.store(HISTORY_KEY, []);
        return Array.isArray(list) ? list : [];
    }

    /* ---------- maths ---------- */

    function lineTotal(item) {
        const qty = Number(item.qty);
        const price = Number(item.price);
        if (!Number.isFinite(qty) || !Number.isFinite(price)) return 0;
        return Math.max(0, qty) * Math.max(0, price);
    }

    function totals(doc) {
        const subtotal = doc.items.reduce(function (sum, item) {
            return sum + lineTotal(item);
        }, 0);

        let discount = Number(doc.discount);
        if (!Number.isFinite(discount) || discount < 0) discount = 0;
        discount = Math.min(discount, subtotal);

        return { subtotal: subtotal, discount: discount, total: subtotal - discount };
    }

    function hasItems(doc) {
        return doc.items.some(function (item) {
            return item.desc.trim() && lineTotal(item) > 0;
        });
    }

    function niceDate(iso) {
        try {
            return new Date(iso + "T12:00:00").toLocaleDateString("en-NG", {
                day: "numeric", month: "long", year: "numeric"
            });
        } catch (error) {
            return iso;
        }
    }

    /* ---------- the printed document ---------- */

    function docHtml(doc, profile) {

        const NAVY = "#0b1f3a";
        const GOLD = "#d4a017";
        const sums = totals(doc);
        const label = doc.type.toUpperCase();

        const rows = doc.items
            .filter(function (item) { return item.desc.trim() || lineTotal(item) > 0; })
            .map(function (item) {
                return "<tr>" +
                    "<td style=\"padding:8px;border-bottom:1px solid #e1e7ef\">" + esc(item.desc) + "</td>" +
                    "<td style=\"padding:8px;border-bottom:1px solid #e1e7ef;text-align:center\">" +
                    esc(item.qty) + "</td>" +
                    "<td style=\"padding:8px;border-bottom:1px solid #e1e7ef;text-align:right\">" +
                    money(item.price) + "</td>" +
                    "<td style=\"padding:8px;border-bottom:1px solid #e1e7ef;text-align:right\">" +
                    money(lineTotal(item)) + "</td></tr>";
            }).join("");

        const cell = "padding:8px;text-align:";

        return "<div style=\"font-family:Arial,Helvetica,sans-serif;color:#18263a\">" +

            "<table style=\"margin-bottom:22px\"><tr>" +
            "<td style=\"vertical-align:top\">" +
            "<h1 style=\"font-size:22px;color:" + NAVY + "\">" +
            esc(profile.business || "Your Business") + "</h1>" +
            (profile.phone ? "<p>" + esc(profile.phone) + "</p>" : "") +
            (profile.address ? "<p>" + esc(profile.address) + "</p>" : "") +
            "</td>" +
            "<td style=\"vertical-align:top;text-align:right\">" +
            "<h2 style=\"font-size:26px;letter-spacing:2px;color:" + GOLD + "\">" + label + "</h2>" +
            "<p><strong>" + esc(doc.number) + "</strong></p>" +
            "<p>" + esc(niceDate(doc.date)) + "</p>" +
            "</td></tr></table>" +

            "<div style=\"margin-bottom:18px;padding:10px 12px;background:#f5f7fb;" +
            "border-left:4px solid " + GOLD + "\">" +
            "<p style=\"font-size:11px;letter-spacing:1px;color:#64748b\">" +
            (doc.type === "Quote" ? "PREPARED FOR" : "BILL TO") + "</p>" +
            "<p><strong>" + esc(doc.client || "Customer") + "</strong></p>" +
            (doc.clientPhone ? "<p>" + esc(doc.clientPhone) + "</p>" : "") +
            "</div>" +

            "<table style=\"font-size:13px\">" +
            "<thead><tr style=\"background:" + NAVY + ";color:#ffffff\">" +
            "<th style=\"" + cell + "left\">Description</th>" +
            "<th style=\"" + cell + "center\">Qty</th>" +
            "<th style=\"" + cell + "right\">Price</th>" +
            "<th style=\"" + cell + "right\">Amount</th></tr></thead>" +
            "<tbody>" + rows + "</tbody></table>" +

            "<table style=\"width:55%;margin:14px 0 0 auto;font-size:13px\">" +
            "<tr><td style=\"padding:5px 8px\">Subtotal</td>" +
            "<td style=\"padding:5px 8px;text-align:right\">" + money(sums.subtotal) + "</td></tr>" +
            (sums.discount > 0
                ? "<tr><td style=\"padding:5px 8px\">Discount</td>" +
                  "<td style=\"padding:5px 8px;text-align:right\">- " + money(sums.discount) + "</td></tr>"
                : "") +
            "<tr style=\"background:" + NAVY + ";color:#ffffff;font-weight:bold\">" +
            "<td style=\"padding:9px 8px\">Total</td>" +
            "<td style=\"padding:9px 8px;text-align:right\">" + money(sums.total) + "</td></tr></table>" +

            (profile.bank
                ? "<div style=\"margin-top:24px\"><p style=\"font-size:11px;letter-spacing:1px;color:#64748b\">" +
                  "PAYMENT DETAILS</p><p>" + esc(profile.bank).replace(/\n/g, "<br>") + "</p></div>"
                : "") +

            (doc.notes.trim()
                ? "<div style=\"margin-top:16px\"><p style=\"font-size:11px;letter-spacing:1px;color:#64748b\">" +
                  "NOTES</p><p>" + esc(doc.notes.trim()).replace(/\n/g, "<br>") + "</p></div>"
                : "") +

            "<p style=\"margin-top:34px;text-align:center;font-size:11px;color:#94a3b8\">" +
            "Created with OQAVIRA</p></div>";
    }

    function whatsappText(doc, profile) {

        const sums = totals(doc);
        const out = [];

        out.push(doc.type.toUpperCase() + " " + doc.number);
        if (profile.business) out.push("From: " + profile.business);
        if (doc.client) out.push("To: " + doc.client);
        out.push("Date: " + niceDate(doc.date));
        out.push("");

        doc.items
            .filter(function (item) { return item.desc.trim() && lineTotal(item) > 0; })
            .forEach(function (item, index) {
                out.push((index + 1) + ". " + item.desc.trim() + " - " + item.qty + " x " +
                    money(item.price) + " = " + money(lineTotal(item)));
            });

        out.push("");
        if (sums.discount > 0) out.push("Discount: - " + money(sums.discount));
        out.push("Total: " + money(sums.total));

        if (profile.bank) {
            out.push("");
            out.push("Payment details:");
            out.push(profile.bank.trim());
        }

        if (doc.notes.trim()) {
            out.push("");
            out.push(doc.notes.trim());
        }

        return out.join("\n");
    }

    /* ---------- screen ---------- */

    T.register("invoice", {
        title: "Invoice Maker",
        tagline: "Create an invoice or quote and share it",
        open: function (body) {

            const profile = Object.assign(
                { business: "", phone: "", address: "", bank: "" },
                T.store(PROFILE_KEY, {})
            );

            let doc = blankDoc("Invoice");
            let numberEdited = false;

            function saveProfile() { T.save(PROFILE_KEY, profile); }

            /* saves the document into history (and counts the number once) */
            function saveDoc() {
                const history = getHistory();
                const index = history.findIndex(function (item) { return item.id === doc.id; });
                const snapshot = JSON.parse(JSON.stringify(doc));
                snapshot.savedAt = Date.now();

                if (index === -1) {
                    history.unshift(snapshot);
                    if (!numberEdited) bumpCounter(doc.type);
                } else {
                    history[index] = snapshot;
                }

                T.save(HISTORY_KEY, history.slice(0, MAX_HISTORY));
            }

            function render() {

                body.replaceChildren();

                /* type toggle */
                const typeBlock = el("section", "oq-block");
                const chips = el("div", "oq-chips");
                TYPES.forEach(function (name) {
                    const chip = el("button", "oq-chip" + (doc.type === name ? " active" : ""), name);
                    chip.type = "button";
                    chip.addEventListener("click", function () {
                        if (doc.type === name) return;
                        doc.type = name;
                        if (!numberEdited) doc.number = peekNumber(name);
                        render();
                    });
                    chips.appendChild(chip);
                });
                typeBlock.append(el("h3", "", "What do you want to make?"), chips);

                /* business */
                const business = el("section", "oq-block");
                business.appendChild(el("h3", "", "Your business"));
                const bRow = el("div", "oq-grid-2");
                bRow.append(
                    field("Business or your name", profile.business, function (v) { profile.business = v; saveProfile(); },
                        { placeholder: "e.g. Musa Electricals" }),
                    field("Phone number", profile.phone, function (v) { profile.phone = v; saveProfile(); },
                        { type: "tel" })
                );
                business.append(
                    bRow,
                    field("Address (optional)", profile.address, function (v) { profile.address = v; saveProfile(); }),
                    field("Payment details (optional)", profile.bank, function (v) { profile.bank = v; saveProfile(); },
                        { multiline: true, rows: 3, placeholder: "Bank name\nAccount number\nAccount name" })
                );

                /* customer */
                const customer = el("section", "oq-block");
                customer.appendChild(el("h3", "", "Customer"));
                const cRow = el("div", "oq-grid-2");
                cRow.append(
                    field("Customer name", doc.client, function (v) { doc.client = v; },
                        { placeholder: "e.g. Mrs. Adeyemi" }),
                    field("Customer phone (optional)", doc.clientPhone, function (v) { doc.clientPhone = v; },
                        { type: "tel" })
                );
                const dRow = el("div", "oq-grid-2");
                dRow.append(
                    field(doc.type + " number", doc.number, function (v) { doc.number = v; numberEdited = true; }),
                    field("Date", doc.date, function (v) { doc.date = v || today(); }, { type: "date" })
                );
                customer.append(cRow, dRow);

                /* items */
                const itemsBlock = el("section", "oq-block");
                itemsBlock.appendChild(el("h3", "", "Items"));
                const itemList = el("div");
                const totalsBox = el("div", "oq-totals");

                function updateTotals() {
                    const sums = totals(doc);
                    totalsBox.replaceChildren();
                    totalsBox.appendChild(el("p", "oq-muted", "Subtotal: " + money(sums.subtotal)));
                    if (sums.discount > 0) {
                        totalsBox.appendChild(el("p", "oq-muted", "Discount: - " + money(sums.discount)));
                    }
                    totalsBox.appendChild(el("strong", "", "Total: " + money(sums.total)));
                }

                function drawItems() {
                    itemList.replaceChildren();

                    doc.items.forEach(function (item, index) {

                        const box = el("div", "oq-item-box");
                        box.appendChild(field("What was done or sold", item.desc,
                            function (v) { item.desc = v; },
                            { placeholder: "e.g. Fix socket and rewire kitchen" }));

                        const row = el("div", "oq-grid-2");
                        row.append(
                            field("Quantity", item.qty, function (v) { item.qty = v; updateTotals(); },
                                { type: "number", min: 0, step: "any", inputMode: "decimal" }),
                            field("Price each (₦)", item.price, function (v) { item.price = v; updateTotals(); },
                                { type: "number", min: 0, step: "any", inputMode: "decimal" })
                        );
                        box.appendChild(row);

                        if (doc.items.length > 1) {
                            const remove = el("button", "oq-btn oq-btn-danger", "Remove item");
                            remove.type = "button";
                            remove.addEventListener("click", function () {
                                doc.items.splice(index, 1);
                                drawItems();
                                updateTotals();
                            });
                            box.appendChild(remove);
                        }

                        itemList.appendChild(box);
                    });
                }

                const addItem = el("button", "oq-btn", "+ Add another item");
                addItem.type = "button";
                addItem.addEventListener("click", function () {
                    doc.items.push({ desc: "", qty: 1, price: "" });
                    drawItems();
                });

                drawItems();

                itemsBlock.append(
                    itemList,
                    addItem,
                    field("Discount (₦, optional)", doc.discount, function (v) { doc.discount = v; updateTotals(); },
                        { type: "number", min: 0, step: "any", inputMode: "decimal" }),
                    totalsBox
                );
                updateTotals();

                /* notes + actions */
                const finish = el("section", "oq-block");
                finish.appendChild(field("Notes (optional)", doc.notes, function (v) { doc.notes = v; },
                    { multiline: true, rows: 3, placeholder: "e.g. Payment due within 7 days. Thank you!" }));

                const actions = el("div", "oq-row");

                function ready() {
                    if (!hasItems(doc)) {
                        T.toast("Add at least one item with a price");
                        return false;
                    }
                    return true;
                }

                const download = el("button", "oq-btn oq-btn-gold", "Download as PDF");
                download.type = "button";
                download.addEventListener("click", function () {
                    if (!ready()) return;
                    saveDoc();
                    T.printHtml(doc.type + " " + doc.number, docHtml(doc, profile));
                    T.toast("Choose \"Save as PDF\" in the print window");
                    drawHistory();
                });

                const share = el("button", "oq-btn oq-btn-green", "Send on WhatsApp");
                share.type = "button";
                share.addEventListener("click", function () {
                    if (!ready()) return;
                    saveDoc();

                    const phone = window.OqShare ? window.OqShare.cleanPhone(doc.clientPhone) : "";
                    const link = "https://wa.me/" + phone + "?text=" +
                        encodeURIComponent(whatsappText(doc, profile));
                    window.open(link, "_blank", "noopener");
                    drawHistory();
                });

                const draft = el("button", "oq-btn", "Save draft");
                draft.type = "button";
                draft.addEventListener("click", function () {
                    saveDoc();
                    T.toast("Saved");
                    drawHistory();
                });

                actions.append(download, share, draft);
                finish.appendChild(actions);

                /* history */
                const historyBlock = el("section", "oq-block");

                function drawHistory() {

                    historyBlock.replaceChildren();
                    const history = getHistory();
                    historyBlock.appendChild(el("h3", "", "Saved documents (" + history.length + ")"));

                    if (!history.length) {
                        historyBlock.appendChild(el("p", "oq-muted",
                            "Invoices and quotes you download, send or save will appear here."));
                        return;
                    }

                    history.forEach(function (item) {

                        const card = el("article", "oq-saved-card");
                        const top = el("div", "oq-saved-top");
                        top.append(
                            el("span", "oq-pill", item.type),
                            el("strong", "", item.number)
                        );
                        card.appendChild(top);

                        card.appendChild(el("p", "oq-muted",
                            [item.client || "No customer name", niceDate(item.date),
                                money(totals(item).total)].join(" · ")));

                        const row = el("div", "oq-row");

                        const open = el("button", "oq-btn oq-btn-gold", "Open");
                        open.type = "button";
                        open.addEventListener("click", function () {
                            doc = JSON.parse(JSON.stringify(item));
                            numberEdited = true;
                            render();
                            body.scrollTop = 0;
                        });

                        const copy = el("button", "oq-btn", "Duplicate");
                        copy.type = "button";
                        copy.addEventListener("click", function () {
                            doc = JSON.parse(JSON.stringify(item));
                            doc.id = newId();
                            doc.number = peekNumber(doc.type);
                            doc.date = today();
                            numberEdited = false;
                            render();
                            body.scrollTop = 0;
                            T.toast("Copied. Edit it and save.");
                        });

                        const remove = el("button", "oq-btn oq-btn-danger", "Delete");
                        remove.type = "button";
                        remove.addEventListener("click", function () {
                            T.save(HISTORY_KEY, getHistory().filter(function (h) { return h.id !== item.id; }));
                            drawHistory();
                        });

                        row.append(open, copy, remove);
                        card.appendChild(row);
                        historyBlock.appendChild(card);
                    });
                }

                drawHistory();

                body.append(typeBlock, business, customer, itemsBlock, finish, historyBlock);
            }

            render();
        }
    });

})();

;

;
/* =====================================================
   OQAVIRA NOTIFICATIONS
   Bell with a red count, and a list of likes, comments
   and replies. Needs oqavira-notifications.sql.
===================================================== */

(function () {

    const T = window.OqTools;
    if (!T) return;

    const el = T.el;
    const POLL_MS = 45000;

    const state = { count: 0, missing: false, bells: [], cards: [], timer: null };

    function ago(iso) {
        const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
        if (s < 60) return "Just now";
        const m = Math.round(s / 60);
        if (m < 60) return m + " min ago";
        const h = Math.round(m / 60);
        if (h < 24) return h + (h === 1 ? " hour ago" : " hours ago");
        const d = Math.round(h / 24);
        if (d < 7) return d + (d === 1 ? " day ago" : " days ago");
        return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
    }

    function initialsOf(name) {
        return String(name || "?").trim().split(/\s+/).slice(0, 2)
            .map(function (p) { return p.charAt(0).toUpperCase(); }).join("") || "?";
    }

    /* ---------- the red count ---------- */

    function paint() {

        const shown = state.count > 99 ? "99+" : String(state.count);

        state.bells.concat(state.cards).forEach(function (badge) {
            badge.textContent = shown;
            badge.classList.toggle("hidden", state.count < 1);
        });

        const base = document.title.replace(/^\(\d+\+?\)\s*/, "");
        document.title = state.count > 0 ? "(" + shown + ") " + base : base;
    }

    async function loggedIn() {
        try {
            const result = await supabaseClient.auth.getUser();
            return !!(result && result.data && result.data.user);
        } catch (error) {
            return false;
        }
    }

    async function refreshCount() {

        if (state.missing || document.hidden) return;

        const dashboard = document.getElementById("dashboard");
        if (!dashboard || dashboard.classList.contains("hidden")) return;

        if (!(await loggedIn())) return;

        try {
            const result = await supabaseClient.rpc("notifications_unread_count");

            if (result.error) {
                /* SQL not run yet: stay quiet */
                if (result.error.code === "PGRST202" || /not find|does not exist/i.test(result.error.message || "")) {
                    state.missing = true;
                }
                return;
            }

            state.count = Number(result.data) || 0;
            paint();

        } catch (error) { /* try again next time */ }
    }

    function start() {
        refreshCount();
        if (!state.timer) state.timer = setInterval(refreshCount, POLL_MS);
    }

    document.addEventListener("visibilitychange", function () {
        if (!document.hidden) refreshCount();
    });

    /* ---------- bell + dashboard card ---------- */

    function makeBell() {

        const button = el("button", "oq-bell", "");
        button.type = "button";
        button.setAttribute("aria-label", "Notifications");
        button.appendChild(el("span", "oq-bell-icon", "🔔"));

        const badge = el("span", "oq-bell-badge hidden", "0");
        button.appendChild(badge);
        state.bells.push(badge);

        button.addEventListener("click", function () { T.open("notifications"); });
        paint();

        return button;
    }

    function addDashboardCard() {

        const grid = document.querySelector("#dashboard .dashboard-grid");
        if (!grid || document.getElementById("oqNotifyCard")) return;

        const card = el("article", "dashboard-card");
        card.id = "oqNotifyCard";
        card.appendChild(el("div", "division-icon", "🔔"));

        const title = el("h3", "", "Notifications ");
        const badge = el("span", "oq-bell-badge oq-bell-inline hidden", "0");
        title.appendChild(badge);
        state.cards.push(badge);

        card.appendChild(title);
        card.appendChild(el("p", "", "See who liked, commented on or replied to your posts."));

        const open = el("button", "btn btn-outline", "Open Notifications");
        open.type = "button";
        open.addEventListener("click", function () { T.open("notifications"); });
        card.appendChild(open);

        const admin = document.getElementById("oqAdminCard");
        grid.insertBefore(card, admin ? admin.nextSibling : grid.firstChild);
        paint();
    }

    /* ---------- the notifications screen ---------- */

    const TEXT = {
        like: "liked your post",
        comment: "commented on your post",
        reply: "replied to your comment",
        review: "reviewed your service"
    };

    const ICON = { like: "❤️", comment: "💬", reply: "↩️", review: "⭐", broadcast: "📢", decision: "📋", support: "🎧", admin_alert: "🛡️", booking_new: "📅", booking_update: "✅", job_new_application: "📄", job_status: "💼", verification: "🛡️" };

    function openCommunity() {

        T.close();

        const section = document.getElementById("communityFeed");
        const opener = document.getElementById("openCommunityBtn");

        if (opener && section && section.classList.contains("hidden")) opener.click();
    }

    async function render(body) {

        const skel = el("div", "");
        for (let i = 0; i < 4; i++) {
            const row = el("div", "oq-skel-row");
            const lines = el("div", "oq-skel-lines");
            const a = el("span", "oq-skel"); a.style.width = "70%";
            const b = el("span", "oq-skel"); b.style.width = "45%";
            lines.append(a, b);
            row.append(el("span", "oq-skel-dot"), lines);
            skel.appendChild(row);
        }
        body.replaceChildren(skel);

        let rows = [];

        try {
            const result = await supabaseClient.rpc("notifications_list", { p_limit: 40, p_offset: 0 });

            if (result.error) throw result.error;
            rows = result.data || [];

        } catch (error) {

            const missing = error && (error.code === "PGRST202" || /not find|does not exist/i.test(error.message || ""));

            body.replaceChildren(el("p", "oq-note", missing
                ? "Notifications are not switched on yet. Run oqavira-notifications.sql in Supabase."
                : "Could not load notifications."));

            if (!missing) {
                const retry = el("button", "btn btn-outline", "Try again");
                retry.type = "button";
                retry.addEventListener("click", function () { render(body); });
                body.appendChild(retry);
            }
            return;
        }

        body.replaceChildren();

        if (!rows.length) {
            const empty = el("div", "oq-notify-empty");
            empty.append(el("div", "oq-notify-empty-icon", "🔔"),
                el("h3", "", "No notifications yet"),
                el("p", "", "You are all caught up. Bookings, applications, replies and announcements will show up here."));
            body.appendChild(empty);
            return;
        }

        const unread = rows.filter(function (r) { return !r.is_read; }).length;

        if (unread) {
            const mark = el("button", "oq-notify-markall", "Mark all as read");
            mark.type = "button";
            mark.addEventListener("click", async function () {
                try { await supabaseClient.rpc("notifications_mark_read", { p_id: null }); } catch (e) { /* ignore */ }
                state.count = 0;
                paint();
                render(body);
            });
            body.appendChild(mark);
        }

        const list = el("div", "oq-notify-list");

        rows.forEach(function (row) {

            const item = el("button", "oq-notify-item" + (row.is_read ? "" : " unread"), "");
            item.type = "button";

            const avatar = el("span", "oq-notify-avatar", "");
            if (row.actor_avatar) {
                const img = document.createElement("img");
                img.src = row.actor_avatar;
                img.alt = "";
                img.addEventListener("error", function () {
                    img.remove();
                    avatar.textContent = initialsOf(row.actor_name);
                });
                avatar.appendChild(img);
            } else {
                avatar.textContent = (row.title ? "O" : initialsOf(row.actor_name));
            }
            avatar.appendChild(el("span", "oq-notify-type", ICON[row.type] || "🔔"));

            const text = el("span", "oq-notify-text", "");
            const line = el("span", "", "");
            if (row.title) {
                line.appendChild(el("strong", "", row.title));
                text.appendChild(line);
                if (row.body) text.appendChild(el("span", "oq-notify-snippet", row.body));
            } else {
                const who = el("strong", "", row.actor_name || "Someone");
                line.append(who, document.createTextNode(" " + (TEXT[row.type] || "did something")));
                text.appendChild(line);
            }

            if (row.post_snippet) text.appendChild(el("span", "oq-notify-snippet", "“" + row.post_snippet + "”"));
            text.appendChild(el("span", "oq-notify-time", ago(row.created_at)));

            item.append(avatar, text);

            item.addEventListener("click", async function () {

                if (!row.is_read) {
                    try { await supabaseClient.rpc("notifications_mark_read", { p_id: row.id }); } catch (e) { /* ignore */ }
                    state.count = Math.max(0, state.count - 1);
                    paint();
                }

                if (row.type === "broadcast" || row.type === "decision") { render(body); return; }

                // alerts that take you straight to the right screen
                const GO = { admin_alert: "openAdminDashboard", booking_new: "openProviderDashboardBtn", job_new_application: "openEmployerApplicantsBtn", job_status: "openMyApplicationsBtn", verification: "openProfileBtn" };
                if (GO[row.type]) {
                    T.close();
                    setTimeout(function () { const b = document.getElementById(GO[row.type]); if (b) b.click(); }, 120);
                    return;
                }
                if (row.type === "booking_update") { T.close(); return; }

                if (row.type === "support" && window.OqSupport) {
                    T.close();
                    setTimeout(function () { window.OqSupport.open(); }, 80);
                    return;
                }

                if (row.type === "review" && typeof window.oqOpenProfile === "function") {
                    const me = await supabaseClient.auth.getUser();
                    const myId = me && me.data && me.data.user && me.data.user.id;
                    T.close();
                    if (myId) setTimeout(function () { window.oqOpenProfile(myId, ""); }, 80);
                    return;
                }

                openCommunity();
            });

            list.appendChild(item);
        });

        body.appendChild(list);
    }

    T.register("notifications", {
        title: "Notifications",
        tagline: "Your updates and alerts",
        open: function (body) { render(body); }
    });

    window.OqNotify = { bell: makeBell, refresh: refreshCount };

    /* cards need the dashboard to exist; keep trying briefly */
    function boot() {
        addDashboardCard();
        start();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }

    try {
        supabaseClient.auth.onAuthStateChange(function () {
            state.missing = false;
            addDashboardCard();
            setTimeout(refreshCount, 600);
        });
    } catch (error) { /* ignore */ }

})();

;
/* =====================================================
   OQAVIRA SEARCH + PROFILE PAGES
   One search box for services, jobs and businesses.
   Tap a name in Community to see that person's page.
   Needs no new SQL.
===================================================== */

(function () {

    const T = window.OqTools;
    if (!T) return;

    const el = T.el;
    const RECENT_KEY = "oq_recent_searches_v1";
    const SUGGESTIONS = ["Plumber", "Electrician", "Cleaning", "Hair", "Driver", "Accountant", "Phone repair", "Carpenter"];

    function say(text) { T.toast(text); }

    function initialsOf(name) {
        return String(name || "?").trim().split(/\s+/).slice(0, 2)
            .map(function (p) { return p.charAt(0).toUpperCase(); }).join("") || "?";
    }

    function place(item) {
        return [item.city, item.state].filter(Boolean).join(", ") || item.location || "";
    }

    function price(item) {
        const n = Number(item.price);
        return Number.isFinite(n) && n > 0 ? T.money(n) : "";
    }

    /* the search text goes inside a filter string: keep it plain */
    function clean(text) {
        return String(text || "").replace(/[%_,()*\\"'`:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
    }

    function recent() {
        try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch (e) { return []; }
    }

    function remember(term) {
        try {
            const list = recent().filter(function (t) { return t.toLowerCase() !== term.toLowerCase(); });
            list.unshift(term);
            localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 6)));
        } catch (e) { /* ignore */ }
    }

    function forget() {
        try { localStorage.removeItem(RECENT_KEY); } catch (e) { /* ignore */ }
    }

    /* ---------- opening a result ---------- */

    function openService(service) {

        const button = document.querySelector('[data-dashboard="services"]');

        T.close();

        if (!button || typeof window.openBookingForm !== "function") { say("Log in to request a service."); return; }

        setTimeout(function () {
            button.click();
            window.openBookingForm(service);
        }, 80);
    }

    function openBusiness(business) {

        T.close();

        if (typeof window.openBusinessDetails !== "function") { say("Log in to see this business."); return; }

        setTimeout(function () { window.openBusinessDetails(business); }, 80);
    }

    function openJob(job) {

        const button = document.querySelector('[data-dashboard="jobs"]');
        const box = document.getElementById("jobSearchInput");

        T.close();

        if (!button) { say("Log in to see jobs."); return; }

        setTimeout(function () {
            if (box) {
                box.value = job.title || "";
                box.dispatchEvent(new Event("input", { bubbles: true }));
            }
            button.click();
        }, 80);
    }

    function openCommunity() {

        T.close();

        const section = document.getElementById("communityFeed");
        const opener = document.getElementById("openCommunityBtn");

        if (opener && section && section.classList.contains("hidden")) opener.click();
    }

    /* ---------- result cards ---------- */

    function resultCard(kind, item, onOpen) {

        const card = el("button", "oq-find-card", "");
        card.type = "button";

        const icon = { service: "🛠️", job: "💼", business: "🏢" }[kind] || "•";
        card.appendChild(el("span", "oq-find-icon", icon));

        const text = el("span", "oq-find-text", "");
        text.appendChild(el("strong", "", item.title || item.name || "Untitled"));

        const meta = [item.category, place(item), price(item)].filter(Boolean).join(" · ");
        if (meta) text.appendChild(el("span", "oq-find-meta", meta));

        card.appendChild(text);
        card.addEventListener("click", function () { onOpen(item); });

        return card;
    }

    function group(title, rows, kind, onOpen) {

        if (!rows.length) return null;

        const box = el("section", "oq-find-group", "");
        box.appendChild(el("h3", "", title + " (" + rows.length + ")"));
        rows.forEach(function (row) { box.appendChild(resultCard(kind, row, onOpen)); });

        return box;
    }

    /* ---------- the search screen ---------- */

    async function runSearch(term) {

        const like = "%" + term + "%";

        const queries = await Promise.all([

            supabaseClient.from("services")
                .select("id, provider_id, title, description, category, price, city, state, latitude, longitude")
                .eq("is_active", true).eq("is_verified", true)
                .or("title.ilike." + like + ",description.ilike." + like + ",category.ilike." + like + ",city.ilike." + like + ",state.ilike." + like)
                .order("created_at", { ascending: false }).limit(8),

            supabaseClient.from("job_listings")
                .select("id, employer_id, title, description, category, location, job_type")
                .eq("status", "approved")
                .or("title.ilike." + like + ",description.ilike." + like + ",category.ilike." + like + ",location.ilike." + like)
                .order("created_at", { ascending: false }).limit(8),

            supabaseClient.from("businesses")
                .select("id, owner_id, name, category, description, phone, email, website, state, city, address, opening_hours, logo_url, created_at")
                .eq("status", "approved")
                .or("name.ilike." + like + ",description.ilike." + like + ",category.ilike." + like + ",city.ilike." + like + ",state.ilike." + like)
                .order("created_at", { ascending: false }).limit(8)
        ]);

        return {
            services: queries[0].data || [],
            jobs: queries[1].data || [],
            businesses: queries[2].data || [],
            failed: queries.every(function (q) { return q.error; })
        };
    }

    T.register("search", {
        title: "Search",
        tagline: "Services, jobs and businesses",
        open: function (body) {

            const form = el("form", "oq-find-form", "");
            form.setAttribute("role", "search");

            const input = document.createElement("input");
            input.type = "search";
            input.className = "oq-find-input";
            input.placeholder = "Try: plumber, hair, Lagos…";
            input.setAttribute("aria-label", "Search OQAVIRA");
            input.autocomplete = "off";
            input.maxLength = 60;

            form.appendChild(input);

            const area = el("div", "oq-find-area", "");
            body.append(form, area);

            let timer = null;
            let ticket = 0;

            function home() {

                area.replaceChildren();

                const saved = recent();

                if (saved.length) {
                    const head = el("div", "oq-find-head", "");
                    head.appendChild(el("strong", "", "Recent"));
                    const clear = el("button", "oq-find-clear", "Clear");
                    clear.type = "button";
                    clear.addEventListener("click", function () { forget(); home(); });
                    head.appendChild(clear);
                    area.appendChild(head);
                    area.appendChild(chips(saved));
                }

                area.appendChild(el("div", "oq-find-head", "")).appendChild(el("strong", "", "Popular searches"));
                area.appendChild(chips(SUGGESTIONS));
            }

            function chips(list) {

                const row = el("div", "oq-find-chips", "");

                list.forEach(function (word) {
                    const chip = el("button", "oq-find-chip", word);
                    chip.type = "button";
                    chip.addEventListener("click", function () {
                        input.value = word;
                        go(true);
                    });
                    row.appendChild(chip);
                });

                return row;
            }

            async function go(save) {

                const term = clean(input.value);

                if (term.length < 2) { home(); return; }

                const mine = ++ticket;
                area.replaceChildren(el("p", "oq-note", "Searching…"));

                let found;

                try {
                    found = await runSearch(term);
                } catch (error) {
                    console.error("Search error:", error);
                    area.replaceChildren(el("p", "oq-note", "Search could not run. Check your connection and try again."));
                    return;
                }

                if (mine !== ticket) return;   // a newer search is running

                area.replaceChildren();

                if (found.failed) {
                    area.appendChild(el("p", "oq-note", "Please log in to search."));
                    return;
                }

                const blocks = [
                    group("Services", found.services, "service", openService),
                    group("Jobs", found.jobs, "job", openJob),
                    group("Businesses", found.businesses, "business", openBusiness)
                ].filter(Boolean);

                if (!blocks.length) {
                    const empty = el("div", "oq-notify-empty", "");
                    empty.append(el("div", "oq-notify-empty-icon", "🔍"),
                        el("h3", "", "Nothing found for “" + term + "”"),
                        el("p", "", "Try a shorter word, or a different spelling."));
                    area.appendChild(empty);
                    area.appendChild(postsRow(term));
                    return;
                }

                if (save) remember(term);
                blocks.forEach(function (block) { area.appendChild(block); });
                area.appendChild(postsRow(term));
            }

            function postsRow(term) {
                const row = el("button", "oq-find-posts", "💬 Search community posts for “" + term + "”");
                row.type = "button";
                row.addEventListener("click", function () {
                    T.close();
                    if (window.OqCommunity && window.OqCommunity.searchPosts) setTimeout(function () { window.OqCommunity.searchPosts(term); }, 120);
                });
                return row;
            }

            input.addEventListener("input", function () {
                clearTimeout(timer);
                timer = setTimeout(function () { go(false); }, 400);
            });

            form.addEventListener("submit", function (event) {
                event.preventDefault();
                clearTimeout(timer);
                go(true);
            });

            home();
            setTimeout(function () { input.focus(); }, 60);
        }
    });

    /* ---------- profile pages ---------- */

    async function loadProfile(userId) {

        const out = { name: "", avatar: "", bio: "", joined: "", services: [], jobs: [], businesses: [], posts: [], rating: null, reviews: [] };

        const jobs = await Promise.all([

            supabaseClient.rpc("get_public_profiles", { p_user_id: userId }),

            supabaseClient.from("services")
                .select("id, provider_id, title, description, category, price, city, state, latitude, longitude")
                .eq("provider_id", userId).eq("is_active", true).eq("is_verified", true)
                .order("created_at", { ascending: false }).limit(10),

            supabaseClient.from("job_listings")
                .select("id, employer_id, title, category, location, job_type")
                .eq("employer_id", userId).eq("status", "approved")
                .order("created_at", { ascending: false }).limit(10),

            supabaseClient.from("businesses")
                .select("id, owner_id, name, category, description, phone, email, website, state, city, address, opening_hours, logo_url, created_at")
                .eq("owner_id", userId).eq("status", "approved").limit(5),

            supabaseClient.from("posts")
                .select("id, content, created_at")
                .eq("user_id", userId)
                .order("created_at", { ascending: false }).limit(5),

            supabaseClient.rpc("provider_rating", { p_provider_id: userId }),
            supabaseClient.rpc("provider_reviews", { p_provider_id: userId, p_limit: 10 })
        ]);

        const row = Array.isArray(jobs[0].data) ? jobs[0].data[0] : jobs[0].data;

        if (row) {
            out.name = ((row.first_name || "") + " " + (row.last_name || "")).trim() ||
                row.display_name || row.username || "";
            out.avatar = row.avatar_url || row.profile_photo_url || "";
            out.bio = row.bio || "";
            out.joined = row.created_at || "";
        }

        // the bio comes from its own small function (works even if get_public_profiles does not return it)
        if (!out.bio) {
            try {
                const b = await supabaseClient.rpc("get_public_bio", { p_user_id: userId });
                if (!b.error && typeof b.data === "string") out.bio = b.data;
            } catch (e) { /* oqavira-bio.sql not installed yet */ }
        }
        if (!out.bio) {
            // your own profile: read it straight from your own row (works even before oqavira-bio.sql)
            try {
                const ses = await supabaseClient.auth.getSession();
                const mine = ses && ses.data && ses.data.session && ses.data.session.user;
                if (mine && mine.id === userId) {
                    const own = await supabaseClient.from("profiles").select("bio").eq("user_id", userId).maybeSingle();
                    if (!own.error && own.data && own.data.bio) out.bio = String(own.data.bio);
                }
            } catch (e) { /* fine */ }
        }

        out.services = jobs[1].data || [];
        out.jobs = jobs[2].data || [];
        out.businesses = jobs[3].data || [];
        out.posts = jobs[4].data || [];

        const rate = Array.isArray(jobs[5].data) ? jobs[5].data[0] : jobs[5].data;
        out.rating = rate && Number(rate.review_count) > 0 ? rate : null;
        out.reviews = jobs[6].data || [];

        return out;
    }

    let profileTarget = null;

    T.register("profile", {
        title: "Profile",
        tagline: "",
        open: function (body) {

            const target = profileTarget || {};
            body.replaceChildren(el("p", "oq-note", "Loading…"));

            loadProfile(target.id).then(async function (data) {

                const me = await supabaseClient.auth.getUser();
                const myId = me && me.data && me.data.user && me.data.user.id;

                const name = data.name || target.name || "OQAVIRA member";
                let verified = data.services.length > 0 || data.businesses.length > 0;
                if (window.OqBadge && target.id && await window.OqBadge.load([target.id])) verified = !!window.OqBadge.get(target.id);

                body.replaceChildren();

                const head = el("div", "oq-prof-head", "");
                const avatar = el("span", "oq-prof-avatar", "");

                if (data.avatar) {
                    const img = document.createElement("img");
                    img.src = data.avatar;
                    img.alt = "";
                    img.addEventListener("error", function () { img.remove(); avatar.textContent = initialsOf(name); });
                    avatar.appendChild(img);
                } else {
                    avatar.textContent = initialsOf(name);
                }

                const nameLine = el("h2", "oq-prof-name", name);
                const trust = window.OqBadge && target.id ? window.OqBadge.get(target.id) : null;
                if (verified) {
                    const badge = trust ? window.OqBadge.make(target.id) : el("span", "ocm-verified", "✓");
                    badge.title = badge.title || "Verified provider or business";
                    nameLine.appendChild(badge);
                }

                head.append(avatar, nameLine);

                if (trust) head.appendChild(window.OqBadge.panel(target.id));
                else if (verified) head.appendChild(el("div", "oq-prof-sub", "Verified on OQAVIRA"));

                if (data.rating) {
                    head.appendChild(el("div", "oq-prof-rating",
                        "★ " + Number(data.rating.avg_rating).toFixed(1) + " · " +
                        data.rating.review_count + (Number(data.rating.review_count) === 1 ? " review" : " reviews")));
                }
                if (data.bio) head.appendChild(el("p", "oq-prof-bio", data.bio));

                if (data.joined) {
                    head.appendChild(el("div", "oq-prof-sub",
                        "Member since " + new Date(data.joined).toLocaleDateString("en-NG", { month: "long", year: "numeric" })));
                }

                if (window.OqTrust) window.OqTrust.decorateProfile(head, target.id, name, myId);

                if (target.id && target.id !== myId) {
                    const message = el("button", "oq-btn oq-btn-gold oq-btn-wide", "💬 Message " + (name.split(" ")[0] || ""));
                    message.type = "button";
                    message.addEventListener("click", function () {
                        T.close();
                        if (typeof window.oqMessageUser === "function") {
                            setTimeout(function () { window.oqMessageUser(target.id, name); }, 80);
                        }
                    });
                    head.appendChild(message);

                    if (typeof window.oqPersonTools === "function") head.appendChild(window.oqPersonTools(target.id, name));
                }

                body.appendChild(head);

                const blocks = [
                    group("Services", data.services, "service", openService),
                    group("Jobs posted", data.jobs, "job", openJob),
                    group("Business", data.businesses, "business", openBusiness)
                ].filter(Boolean);

                blocks.forEach(function (block) { body.appendChild(block); });

                if (data.reviews.length) {

                    const box = el("section", "oq-find-group", "");
                    box.appendChild(el("h3", "", "Reviews"));

                    data.reviews.forEach(function (review) {
                        const card = el("div", "oq-review-card", "");
                        card.appendChild(el("div", "oq-review-stars", "★".repeat(review.rating) + "☆".repeat(5 - review.rating)));
                        if (review.comment) card.appendChild(el("p", "", review.comment));
                        card.appendChild(el("small", "", (review.reviewer_name || "Customer") +
                            (review.service_title ? " · " + review.service_title : "")));
                        box.appendChild(card);
                    });

                    body.appendChild(box);
                }

                if (data.posts.length) {

                    const box = el("section", "oq-find-group", "");
                    box.appendChild(el("h3", "", "Recent posts"));

                    data.posts.forEach(function (post) {
                        const card = el("button", "oq-find-card", "");
                        card.type = "button";
                        card.appendChild(el("span", "oq-find-icon", "📝"));
                        const text = el("span", "oq-find-text", "");
                        const snippet = String(post.content || "");
                        text.appendChild(el("strong", "", snippet.length > 90 ? snippet.slice(0, 90) + "…" : snippet));
                        text.appendChild(el("span", "oq-find-meta", new Date(post.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })));
                        card.appendChild(text);
                        card.addEventListener("click", openCommunity);
                        box.appendChild(card);
                    });

                    body.appendChild(box);
                }

                if (!blocks.length && !data.posts.length && !data.reviews.length) {
                    body.appendChild(el("p", "oq-note", "Nothing to show yet."));
                }

            }).catch(function (error) {
                console.error("Profile error:", error);
                body.replaceChildren(el("p", "oq-note", "Could not load this profile."));
            });
        }
    });

    window.oqOpenProfile = function (userId, name) {
        if (!userId) return;
        profileTarget = { id: userId, name: name || "" };
        try { supabaseClient.rpc("profile_view_log", { p_user_id: userId }).then(function () {}, function () {}); } catch (e) { /* optional */ }
        T.open("profile");
    };

    /* ---------- entry points ---------- */

    function addSearchCard() {

        const grid = document.querySelector("#dashboard .dashboard-grid");
        if (!grid || document.getElementById("oqSearchCard")) return;

        const card = el("article", "dashboard-card", "");
        card.id = "oqSearchCard";
        card.appendChild(el("div", "division-icon", "🔍"));
        card.appendChild(el("h3", "", "Search OQAVIRA"));
        card.appendChild(el("p", "", "Find services, jobs and businesses in one place."));

        const open = el("button", "btn btn-outline", "Start searching");
        open.type = "button";
        open.addEventListener("click", function () { T.open("search"); });
        card.appendChild(open);

        const anchor = document.getElementById("oqNotifyCard") || document.getElementById("oqAdminCard");
        grid.insertBefore(card, anchor ? anchor.nextSibling : grid.firstChild);
    }

    function addGroupsCard() {

        const grid = document.querySelector("#dashboard .dashboard-grid");
        if (!grid || document.getElementById("oqGroupsCard")) return;

        const card = el("article", "dashboard-card", "");
        card.id = "oqGroupsCard";
        card.appendChild(el("div", "division-icon", "👥"));
        card.appendChild(el("h3", "", "Groups"));
        card.appendChild(el("p", "", "Join groups like Lagos Electricians, or start your own."));

        const open = el("button", "btn btn-outline", "Explore groups");
        open.type = "button";
        open.addEventListener("click", function () { T.open("groups"); });
        card.appendChild(open);

        const anchor = document.getElementById("oqSearchCard");
        grid.insertBefore(card, anchor ? anchor.nextSibling : grid.firstChild);
    }

    window.OqFind = {
        searchButton: function () {
            const button = el("button", "oq-bell", "🔍");
            button.type = "button";
            button.setAttribute("aria-label", "Search");
            button.addEventListener("click", function () { T.open("search"); });
            return button;
        }
    };

    function boot() { addSearchCard(); addGroupsCard(); }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", boot);
    } else {
        boot();
    }

    setTimeout(function () { addSearchCard(); addGroupsCard(); }, 1500);

})();

;
/* =====================================================
   OQAVIRA MESSAGING CHECK
   Tells you in plain words why messaging may not work on
   this phone, and can re-register this phone's secure key.
===================================== */

(function () {

    const T = window.OqTools;
    if (!T) return;

    const el = T.el;

    function line(ok, title, detail) {

        const row = el("div", "oq-check-row " + (ok === true ? "ok" : ok === false ? "bad" : "info"), "");
        row.appendChild(el("span", "oq-check-icon", ok === true ? "✅" : ok === false ? "❌" : "ℹ️"));

        const text = el("span", "oq-check-text", "");
        text.appendChild(el("strong", "", title));
        if (detail) text.appendChild(el("small", "", detail));
        row.appendChild(text);

        return row;
    }

    async function run(out) {

        out.replaceChildren(el("p", "oq-note", "Checking…"));

        const rows = [];
        const add = function (ok, title, detail) { rows.push(line(ok, title, detail)); };

        /* 1. secure connection */
        const secure = !!window.isSecureContext && !!(window.crypto && window.crypto.subtle);

        add(secure, "Secure connection",
            secure ? location.protocol + "//" + (location.host || "this device")
                   : "Encrypted chat needs https. This page is open on " + location.protocol +
                     "//" + location.host + ". Open the https address of the site instead.");

        /* 2. private key storage */
        let storage = false;
        try { storage = typeof indexedDB !== "undefined" && !!indexedDB; } catch (e) { storage = false; }
        add(storage, "Key storage on this phone",
            storage ? "Available" : "This browser blocks storage. Turn off private/incognito mode and try again.");

        /* 3. logged in */
        let user = null;
        try {
            const result = await supabaseClient.auth.getUser();
            user = result && result.data && result.data.user;
        } catch (e) { user = null; }

        add(!!user, "Logged in", user ? "Yes" : "Please log in first.");

        if (user && secure && storage) {

            /* 4. this phone's identity */
            let identity = null;
            try {
                await window.oqaviraGetOrCreateDeviceIdentity();
                identity = await window.oqaviraEnsureSigningIdentity();

                if (!identity || !identity.deviceId) throw new Error("The key on this phone is incomplete.");

                add(true, "This phone has a secure key", "Device " + String(identity.deviceId).slice(0, 8) + "…");
            } catch (error) {
                add(false, "This phone has a secure key", (error && error.message) || "Could not create it.");
            }

            /* 5. registered online */
            try {
                const result = await supabaseClient
                    .from("user_device_keys").select("device_id, revoked_at")
                    .eq("user_id", user.id);

                if (result.error) throw result.error;

                const all = result.data || [];
                const active = all.filter(function (d) { return !d.revoked_at; });
                const here = identity && active.some(function (d) { return d.device_id === identity.deviceId; });

                add(!!here, "This phone is registered with OQAVIRA",
                    here ? active.length + " active device(s) on your account"
                         : "Not registered yet. Tap “Repair messaging” below.");

            } catch (error) {
                add(false, "This phone is registered with OQAVIRA", (error && error.message) || "Could not check.");
            }

            /* 6. keys pass verification (what other people see) */
            try {
                const verified = await window.oqaviraGetUserDeviceKeys(user.id);
                add(verified.length > 0, "Other people can verify your key",
                    verified.length > 0 ? verified.length + " verified device(s)"
                                        : "Your key did not pass verification. Tap “Repair messaging”.");
            } catch (error) {
                add(false, "Other people can verify your key", (error && error.message) || "Could not check.");
            }
        }

        const failed = rows.some(function (r) { return r.classList.contains("bad"); });

        out.replaceChildren();
        rows.forEach(function (r) { out.appendChild(r); });

        out.appendChild(el("p", "oq-note", failed
            ? "Something needs fixing. Tap “Repair messaging”, then check again. If it still fails, send a screenshot of this page to support."
            : "This phone looks ready. If someone still cannot message you, ask them to run this check on their phone too."));

        const actions = el("div", "oq-row", "");

        const again = el("button", "oq-btn", "Check again");
        again.type = "button";
        again.addEventListener("click", function () { run(out); });

        const repair = el("button", "oq-btn oq-btn-gold", "Repair messaging");
        repair.type = "button";
        repair.addEventListener("click", async function () {

            repair.disabled = true;
            repair.textContent = "Repairing…";

            try {
                await window.oqaviraRegisterDevice();
                T.toast("Messaging repaired on this phone");
            } catch (error) {
                T.toast("Repair failed: " + ((error && error.message) || "unknown error"));
            }

            run(out);
        });

        actions.append(again, repair);
        out.appendChild(actions);
    }

    T.register("msgcheck", {
        title: "Messaging check",
        tagline: "Why can’t I send or receive?",
        open: function (body) {
            const out = el("div", "oq-check", "");
            body.appendChild(out);
            run(out);
        }
    });

    function addCard() {

        const grid = document.querySelector("#dashboard .dashboard-grid");
        if (!grid || document.getElementById("oqCheckCard")) return;

        const card = el("article", "dashboard-card", "");
        card.id = "oqCheckCard";
        card.appendChild(el("div", "division-icon", "🔧"));
        card.appendChild(el("h3", "", "Messaging check"));
        card.appendChild(el("p", "", "Can’t send or receive messages? Find out why and fix it."));

        const open = el("button", "btn btn-outline", "Run the check");
        open.type = "button";
        open.addEventListener("click", function () { T.open("msgcheck"); });
        card.appendChild(open);

        grid.appendChild(card);
    }

    function boot() { addCard(); }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();

    setTimeout(addCard, 1500);

    /* also offer it right inside the chat when sending fails */
    document.addEventListener("click", function (event) {
        const target = event.target;
        if (target && target.id === "oqCheckLink") { event.preventDefault(); T.open("msgcheck"); }
    });

})();

;
/* =====================================================
   OQAVIRA TRUST + GROWTH
   - automatic secure-chat setup
   - reviews and star ratings for services
   - Safety and rules page
   - weekly numbers on the admin dashboard
   Needs oqavira-trust-and-growth.sql (the app works without it)
===================================================== */

(function () {

    const T = window.OqTools;
    if (!T) return;

    const el = T.el;
    const say = function (text) { T.toast(text); };

    function friendlyError(error, fallback) {
        const text = String((error && error.message) || "");
        return /^OQAVIRA:/.test(text) ? text.replace(/^OQAVIRA:\s*/, "") : (fallback || "Something went wrong.");
    }

    function isMissing(error) {
        return !!error && /PGRST202|42883|Could not find|does not exist/i.test(String(error.code) + " " + String(error.message));
    }

    /* ---------- 1. secure chat sets itself up ---------- */

    let ensureRun = null;

    window.oqEnsureMyDevice = function () {

        if (ensureRun) return ensureRun;

        ensureRun = (async function () {

            for (let attempt = 1; attempt <= 3; attempt++) {
                try {
                    await window.oqaviraRegisterDevice();
                    return true;
                } catch (error) {
                    await new Promise(function (resolve) { setTimeout(resolve, attempt * 1500); });
                }
            }

            ensureRun = null;     // try again next time
            return false;

        })();

        return ensureRun;
    };

    try {
        supabaseClient.auth.onAuthStateChange(function (event, session) {
            if (session && session.user) {
                ensureRun = null;
                setTimeout(function () { window.oqEnsureMyDevice(); }, 2500);
            }
        });
    } catch (error) { /* ignore */ }

    /* ---------- 2. star ratings on service cards ---------- */

    const ratingCache = {};
    let ratingQueue = {};
    let ratingTimer = null;
    let ratingsOff = false;

    function paintRating(span, info) {
        if (!info || !Number(info.review_count)) { span.classList.add("hidden"); return; }
        span.textContent = "★ " + Number(info.avg_rating).toFixed(1) + " (" + info.review_count + ")";
        span.title = info.review_count + (Number(info.review_count) === 1 ? " review" : " reviews");
        span.classList.remove("hidden");
    }

    async function flushRatings() {

        ratingTimer = null;

        const batch = ratingQueue;
        ratingQueue = {};

        const ids = Object.keys(batch);
        if (!ids.length || ratingsOff) return;

        try {
            const result = await supabaseClient.rpc("ratings_for_services", { p_ids: ids });

            if (result.error) {
                if (isMissing(result.error)) ratingsOff = true;
                return;
            }

            ids.forEach(function (id) { ratingCache[id] = { review_count: 0 }; });
            (result.data || []).forEach(function (row) { ratingCache[row.service_id] = row; });

            ids.forEach(function (id) {
                batch[id].forEach(function (span) { paintRating(span, ratingCache[id]); });
            });

        } catch (error) { /* ratings are optional */ }
    }

    window.OqRatings = {
        request: function (serviceId, span) {

            if (ratingsOff) return;

            if (ratingCache[serviceId]) { paintRating(span, ratingCache[serviceId]); return; }

            (ratingQueue[serviceId] = ratingQueue[serviceId] || []).push(span);

            if (!ratingTimer) ratingTimer = setTimeout(flushRatings, 150);
        }
    };

    /* ---------- 3. my service requests + rating ---------- */

    function rateDialog(booking, done) {

        const overlay = el("div", "adm-overlay", "");
        const box = el("div", "adm-dialog oq-report-dialog", "");
        box.setAttribute("role", "dialog");
        box.setAttribute("aria-modal", "true");

        box.appendChild(el("h3", "", "Rate this service"));
        box.appendChild(el("p", "adm-note", booking.service_title || "Service"));

        let rating = Number(booking.my_rating) || 0;

        const row = el("div", "oq-stars", "");
        const stars = [];

        function paint() {
            stars.forEach(function (star, index) {
                star.classList.toggle("on", index < rating);
                star.textContent = index < rating ? "★" : "☆";
            });
        }

        for (let i = 1; i <= 5; i++) {
            const star = el("button", "oq-star", "☆");
            star.type = "button";
            star.setAttribute("aria-label", i + (i === 1 ? " star" : " stars"));
            star.addEventListener("click", function () { rating = i; error.textContent = ""; paint(); });
            stars.push(star);
            row.appendChild(star);
        }

        const comment = document.createElement("textarea");
        comment.className = "adm-input";
        comment.rows = 3;
        comment.maxLength = 400;
        comment.placeholder = "Tell others about your experience (optional)";
        comment.value = booking.my_comment || "";

        const error = el("p", "adm-error", "");

        const cancel = el("button", "btn btn-outline", "Cancel");
        cancel.type = "button";
        const send = el("button", "btn btn-gold", booking.my_rating ? "Update review" : "Submit review");
        send.type = "button";

        const actions = el("div", "adm-actions", "");
        actions.append(cancel, send);

        box.append(row, comment, error, actions);
        overlay.appendChild(box);
        document.body.appendChild(overlay);
        paint();

        const close = function () { overlay.remove(); };

        cancel.addEventListener("click", close);
        overlay.addEventListener("click", function (event) { if (event.target === overlay) close(); });

        send.addEventListener("click", async function () {

            if (!rating) { error.textContent = "Please choose 1 to 5 stars."; return; }

            send.disabled = true;

            const result = await supabaseClient.rpc("review_submit", {
                p_service_id: booking.service_id, p_rating: rating, p_comment: comment.value
            });

            if (result.error) {
                error.textContent = isMissing(result.error)
                    ? "Reviews are not switched on yet. Run oqavira-trust-and-growth.sql in Supabase."
                    : friendlyError(result.error, "Could not save your review.");
                send.disabled = false;
                return;
            }

            close();
            say("Thanks for your review");
            delete ratingCache[booking.service_id];
            if (done) done();
        });
    }

    const STATUS_LABEL = {
        pending: "Waiting for the provider", accepted: "Accepted", in_progress: "In progress",
        completed: "Completed", declined: "Declined", rejected: "Declined", cancelled: "Cancelled"
    };

    T.register("mybookings", {
        title: "My requests",
        tagline: "Your service requests and reviews",
        open: function (body) {

            async function draw() {

                body.replaceChildren(el("p", "oq-note", "Loading…"));

                const result = await supabaseClient.rpc("my_bookings");

                if (result.error) {
                    body.replaceChildren(el("p", "oq-note", isMissing(result.error)
                        ? "Run oqavira-trust-and-growth.sql in Supabase to switch this on."
                        : friendlyError(result.error, "Could not load your requests.")));
                    return;
                }

                const rows = result.data || [];

                if (!rows.length) {
                    const empty = el("div", "oq-notify-empty", "");
                    empty.append(el("div", "oq-notify-empty-icon", "📋"),
                        el("h3", "", "No requests yet"),
                        el("p", "", "When you request a service, you can follow it here and review the provider when the work is done."));
                    body.replaceChildren(empty);
                    return;
                }

                body.replaceChildren();

                rows.forEach(function (row) {

                    const card = el("div", "oq-find-card oq-booking-card", "");
                    const text = el("span", "oq-find-text", "");

                    text.appendChild(el("strong", "", row.service_title || "Service"));
                    text.appendChild(el("span", "oq-find-meta", "Provider: " + (row.provider_name || "—")));
                    text.appendChild(el("span", "oq-booking-status s-" + row.status, STATUS_LABEL[row.status] || row.status));

                    if (row.my_rating) {
                        text.appendChild(el("span", "oq-review-stars", "Your rating: " + "★".repeat(row.my_rating) + "☆".repeat(5 - row.my_rating)));
                    }

                    card.appendChild(text);

                    const side = el("span", "oq-booking-side", "");

                    const profile = el("button", "oq-btn", "Profile");
                    profile.type = "button";
                    profile.addEventListener("click", function () {
                        T.close();
                        if (typeof window.oqOpenProfile === "function") {
                            setTimeout(function () { window.oqOpenProfile(row.provider_id, row.provider_name); }, 80);
                        }
                    });
                    side.appendChild(profile);

                    if (row.status === "completed") {
                        const rate = el("button", "oq-btn oq-btn-gold", row.my_rating ? "Edit review" : "★ Rate");
                        rate.type = "button";
                        rate.addEventListener("click", function () { rateDialog(row, draw); });
                        side.appendChild(rate);
                    }

                    card.appendChild(side);
                    body.appendChild(card);
                });
            }

            draw();
        }
    });

    /* ---------- 4. safety and rules ---------- */

    const GUIDE = [
        {
            title: "How OQAVIRA works",
            lines: [
                "Services: find a provider, send a request, and agree the details in chat.",
                "Jobs: employers post jobs, job seekers apply and talk to the employer.",
                "Business: owners create a profile so customers can find them.",
                "Community: share updates, join groups and post stories. Stories disappear after 24 hours.",
                "A ✓ badge means OQAVIRA checked the provider or business."
            ]
        },
        {
            title: "Stay safe from scams",
            lines: [
                "Agree the price before work starts. Do not pay the full amount upfront.",
                "Never share your password, bank PIN or the code sent to your phone, even with someone who says they work for OQAVIRA.",
                "Be careful with “too good to be true” jobs, and never pay to get a job.",
                "Keep your conversation on OQAVIRA so there is a record if something goes wrong.",
                "Meet new people in a public place, and tell someone where you are going.",
                "If something feels wrong, report it. It takes a few seconds."
            ]
        },
        {
            title: "Community rules",
            lines: [
                "Be respectful. No insults, threats or bullying.",
                "No spam, adverts in every post, or fake listings.",
                "No adult, violent or illegal content.",
                "New accounts cannot post links or phone numbers for their first 3 days. This protects everyone from scams.",
                "Posts, stories or groups reported by 3 different people are hidden until an admin checks them.",
                "Breaking the rules can lead to removed content or a restricted account."
            ]
        },
        {
            title: "Messages",
            lines: [
                "Chats are encrypted. Only you and the other person can read them.",
                "Both people need to be logged in at least once on their phone for chat to work.",
                "If a message will not send, open Dashboard → Messaging check and tap Repair messaging.",
                "Keep your 24-word recovery phrase somewhere safe. It is the only way to restore old chats on a new phone."
            ]
        },
        {
            title: "How to report something",
            lines: [
                "Posts, jobs, services and businesses: tap Report on the card.",
                "Stories: tap the 🚩 at the top of the story.",
                "Groups: tap 🚩 Report in the group header.",
                "Choose a reason. Our admins review every report."
            ]
        }
    ];

    T.register("guide", {
        title: "Safety and rules",
        tagline: "Using OQAVIRA safely",
        open: function (body) {

            GUIDE.forEach(function (section, index) {

                const block = document.createElement("details");
                block.className = "oq-guide";
                if (index === 1) block.open = true;

                block.appendChild(el("summary", "", section.title));

                const list = el("ul", "", "");
                section.lines.forEach(function (line) { list.appendChild(el("li", "", line)); });
                block.appendChild(list);

                body.appendChild(block);
            });

            if (window.OqWelcome) {
                const tour = el("button", "oq-btn oq-btn-wide", "▶ Take the welcome tour again");
                tour.type = "button";
                tour.addEventListener("click", function () { T.close(); setTimeout(function () { window.OqWelcome.show(); }, 150); });
                body.appendChild(tour);
            }

            const more = el("button", "oq-btn oq-btn-wide", "Open the Help Centre");
            more.type = "button";
            more.addEventListener("click", function () {
                T.close();
                const open = document.getElementById("openHelpCentreBtn");
                if (open) setTimeout(function () { open.click(); }, 80);
            });
            body.appendChild(more);
        }
    });

    /* ---------- dashboard cards ---------- */

    function card(id, icon, title, text, button, onClick) {

        const grid = document.querySelector("#dashboard .dashboard-grid");
        if (!grid || document.getElementById(id)) return;

        const node = el("article", "dashboard-card", "");
        node.id = id;
        node.appendChild(el("div", "division-icon", icon));
        node.appendChild(el("h3", "", title));
        node.appendChild(el("p", "", text));

        const open = el("button", "btn btn-outline", button);
        open.type = "button";
        open.addEventListener("click", onClick);
        node.appendChild(open);

        grid.appendChild(node);
    }

    function addCards() {
        card("oqBookingsCard", "📋", "My requests", "Follow your service requests and review providers.", "Open my requests",
            function () { T.open("mybookings"); });
        card("oqGuideCard", "🛡️", "Safety and rules", "Stay safe from scams and learn the community rules.", "Read the guide",
            function () { T.open("guide"); });
    }

    /* ---------- 5. admin: this week's numbers ---------- */

    function growthPanel() {

        let panel = document.getElementById("oqGrowthPanel");
        if (panel) return panel;

        const grid = document.querySelector("#adminDashboard .admin-stats-grid");
        if (!grid) return null;

        panel = el("div", "admin-panel", "");
        panel.id = "oqGrowthPanel";
        grid.parentNode.insertBefore(panel, grid.nextSibling);

        return panel;
    }

    async function loadGrowth() {

        const panel = growthPanel();
        if (!panel) return;

        panel.replaceChildren(el("p", "oq-note", "Loading this week’s numbers…"));

        const result = await supabaseClient.rpc("admin_growth_stats");

        panel.replaceChildren();

        const head = el("div", "admin-panel-header", "");
        const title = el("div", "", "");
        title.appendChild(el("h3", "", "📈 This week"));
        title.appendChild(el("p", "", "Last 7 days compared with the 7 days before."));
        head.appendChild(title);

        const refresh = el("button", "btn btn-outline", "Refresh");
        refresh.type = "button";
        refresh.addEventListener("click", loadGrowth);
        head.appendChild(refresh);

        panel.appendChild(head);

        if (result.error) {
            panel.appendChild(el("p", "oq-note", isMissing(result.error)
                ? "Run oqavira-trust-and-growth.sql in Supabase to see weekly numbers."
                : friendlyError(result.error, "Could not load the numbers.")));
            return;
        }

        const grid = el("div", "oq-growth-grid", "");

        (result.data || []).forEach(function (row) {

            const now = Number(row.this_week) || 0;
            const before = Number(row.last_week) || 0;

            let change = "no change";
            let tone = "flat";

            if (now > before) {
                tone = "up";
                change = before === 0 ? "new activity" : "▲ " + Math.round(((now - before) / before) * 100) + "%";
            } else if (now < before) {
                tone = "down";
                change = "▼ " + Math.round(((before - now) / before) * 100) + "%";
            }

            const tile = el("div", "oq-growth-tile", "");
            tile.appendChild(el("span", "oq-growth-label", row.metric));
            tile.appendChild(el("strong", "oq-growth-number", String(now)));
            tile.appendChild(el("span", "oq-growth-change " + tone, change));
            tile.appendChild(el("small", "", "Total: " + row.total));
            grid.appendChild(tile);
        });

        panel.appendChild(grid);
    }

    function wireAdmin() {

        const open = document.getElementById("openAdminDashboard");
        if (open && !open.dataset.oqGrowth) {
            open.dataset.oqGrowth = "1";
            open.addEventListener("click", function () { setTimeout(loadGrowth, 300); });
        }

        const nav = document.querySelector('#adminDashboard .admin-nav-link[href="#adminOverview"]');
        if (nav && !nav.dataset.oqGrowth) {
            nav.dataset.oqGrowth = "1";
            nav.addEventListener("click", function () { setTimeout(loadGrowth, 200); });
        }
    }

    function boot() { addCards(); wireAdmin(); }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();

    setTimeout(boot, 1500);

})();


/* =========================================================
   OQAVIRA ADMIN TOOLS
   User manager, reviews, announcements, broadcast, banned words,
   repeat offenders, activity log, CSV export, approvals overview.
   Needs oqavira-admin-tools.sql (the screens tell you if it is missing).
   ========================================================= */
(function () {

    const T = window.OqTools;
    if (!T) return;

    const el = T.el;
    const say = function (text) { T.toast(text); };

    function isMissing(error) {
        return !!error && /PGRST202|42883|Could not find|does not exist/i.test(String(error.code) + " " + String(error.message));
    }

    function friendly(error, fallback) {
        const text = String((error && error.message) || "");
        return /^OQAVIRA:/.test(text) ? text.replace(/^OQAVIRA:\s*/, "") : (fallback || "Something went wrong.");
    }

    function when(iso) {
        try {
            return new Date(iso).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
        } catch (e) { return ""; }
    }

    async function call(name, args) {
        const result = await supabaseClient.rpc(name, args || {});
        if (result.error) throw result.error;
        return result.data;
    }

    function missingNote() {
        return el("p", "oq-note", "Run oqavira-admin-tools.sql in Supabase once to switch this tool on.");
    }

    function showError(box, error, fallback) {
        box.replaceChildren(isMissing(error) ? missingNote() : el("p", "oq-note", friendly(error, fallback)));
    }

    function button(label, cls, onClick) {
        const b = el("button", cls || "btn btn-outline", label);
        b.type = "button";
        b.addEventListener("click", onClick);
        return b;
    }

    function input(placeholder, type) {
        const i = document.createElement("input");
        i.type = type || "text";
        i.placeholder = placeholder || "";
        i.className = "oq-at-input";
        return i;
    }

    function area(placeholder, max) {
        const a = document.createElement("textarea");
        a.rows = 3;
        a.placeholder = placeholder || "";
        if (max) a.maxLength = max;
        a.className = "oq-at-input";
        return a;
    }

    function select(options) {
        const s = document.createElement("select");
        s.className = "oq-at-input";
        options.forEach(function (o) {
            const opt = el("option", "", o[1]);
            opt.value = o[0];
            s.appendChild(opt);
        });
        return s;
    }

    function labelled(text, control) {
        const wrap = el("label", "oq-at-field", "");
        wrap.appendChild(el("span", "", text));
        wrap.appendChild(control);
        return wrap;
    }

    function card(title, lines) {
        const c = el("div", "oq-at-card", "");
        if (title) c.appendChild(el("strong", "", title));
        (lines || []).forEach(function (line) { if (line) c.appendChild(el("p", "oq-at-line", line)); });
        return c;
    }

    function csvCell(value) {
        if (value === null || value === undefined) return "";
        let text = typeof value === "object" ? JSON.stringify(value) : String(value);
        if (/^[=+\-@]/.test(text)) text = "'" + text;           // stops spreadsheet formulas
        return '"' + text.replace(/"/g, '""') + '"';
    }

    function downloadCsv(name, rows) {

        if (!rows.length) { say("Nothing to export yet."); return; }

        const columns = [];
        rows.forEach(function (row) {
            Object.keys(row).forEach(function (key) { if (columns.indexOf(key) < 0) columns.push(key); });
        });

        const lines = [columns.map(csvCell).join(",")];
        rows.forEach(function (row) {
            lines.push(columns.map(function (key) { return csvCell(row[key]); }).join(","));
        });

        const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }

    /* ---------- screen with tabs ---------- */

    /* third item: who may see it (a = admin, m = moderator) */
    const TABS = [
        ["overview",  "Overview",  "am"],
        ["users",     "Users",     "am"],
        ["reviews",   "Reviews",   "am"],
        ["announce",  "Announce",  "a"],
        ["broadcast", "Broadcast", "a"],
        ["words",     "Words",     "am"],
        ["offenders", "Offenders", "am"],
        ["userreports", "People", "am"],
        ["messaging", "Messaging", "am"],
        ["team",      "Team",      "a"],
        ["activity",  "Activity",  "a"],
        ["export",    "Export",    "a"]
    ];

    let roleCache = { user: null, role: null };

    async function staffRole() {
        try {
            const auth = await supabaseClient.auth.getSession();
            const id = auth && auth.data && auth.data.session && auth.data.session.user && auth.data.session.user.id;
            if (!id) return null;
            if (roleCache.user === id) return roleCache.role;
            const result = await supabaseClient.rpc("oq_staff_role");
            roleCache = { user: id, role: result.error ? null : (result.data || null) };
            return roleCache.role;
        } catch (e) { return null; }
    }
    window.oqStaffRole = staffRole;

    const views = {};
    let activeTab = "overview";

    window.OqAdminTools = {
        open: function (tab) {
            if (tab && TABS.some(function (t) { return t[0] === tab; })) activeTab = tab;
            T.open("admintools");
        }
    };

    T.register("admintools", {
        title: "Admin tools",
        tagline: "Manage people, content and messages",
        open: async function (body) {

            body.replaceChildren(el("p", "oq-note", "Loading…"));
            const role = await staffRole();
            if (!role) { body.replaceChildren(el("p", "oq-note", "This area is for the OQAVIRA team.")); return; }
            const flag = role === "admin" ? "a" : "m";
            if (TABS.every(function (t) { return t[0] !== activeTab || t[2].indexOf(flag) < 0; }) === false) { /* tab allowed */ } else { activeTab = "overview"; }

            const bar = el("div", "oq-at-tabs", "");
            const stage = el("div", "oq-at-stage", "");

            function show(id) {
                activeTab = id;
                Array.prototype.forEach.call(bar.children, function (b) {
                    b.classList.toggle("active", b.dataset.tab === id);
                });
                stage.replaceChildren(el("p", "oq-note", "Loading…"));
                Promise.resolve(views[id](stage, show)).catch(function (error) {
                    console.error("Admin tool error:", error);
                    showError(stage, error, "Could not load this tool.");
                });
            }

            TABS.filter(function (t) { return t[2].indexOf(flag) >= 0; }).forEach(function (tab) {
                const b = el("button", "oq-at-tab", tab[1]);
                b.type = "button";
                b.dataset.tab = tab[0];
                b.addEventListener("click", function () { show(tab[0]); });
                bar.appendChild(b);
            });

            body.replaceChildren(bar, stage);
            show(activeTab);
        }
    });

    /* ---------- overview + approvals ---------- */

    function goToAdminSection(hash) {
        T.close();
        setTimeout(function () {
            const open = document.getElementById("openAdminDashboard");
            const dash = document.getElementById("adminDashboard");
            if (open && dash && dash.classList.contains("hidden")) open.click();
            setTimeout(function () {
                const link = document.querySelector('#adminDashboard .admin-nav-link[href="' + hash + '"]');
                if (link) link.click();
            }, 250);
        }, 120);
    }

    views.overview = async function (box, show) {

        const counts = await call("admin_pending_counts");
        box.replaceChildren();

        box.appendChild(el("h3", "oq-at-h", "Waiting for you"));

        const items = [
            ["businesses", "Businesses to approve", "#adminBusinesses"],
            ["jobs", "Jobs to approve", "#adminJobs"],
            ["services", "Services to approve", "#adminServices"],
            ["reports", "Open reports", "#adminReports"],
            ["story_group_reports", "Story and group reports", null],
            ["user_reports", "Reports about people", "userreports"],
            ["flagged_words", "Flagged by banned words", "words"]
        ];

        const grid = el("div", "oq-at-grid", "");
        let any = false;

        items.forEach(function (item) {
            const n = counts && counts[item[0]];
            if (n === null || n === undefined) return;        // that table is not in this database
            if (roleCache.role !== "admin" && item[2] && item[2] !== "words" && item[2] !== "userreports") return;
            any = true;
            const tile = el("button", "oq-at-tile" + (Number(n) > 0 ? " hot" : ""), "");
            tile.type = "button";
            tile.appendChild(el("strong", "", String(n)));
            tile.appendChild(el("span", "", item[1]));
            tile.addEventListener("click", function () {
                if (item[2] === "words" || item[2] === "userreports") show(item[2]);
                else if (item[2]) goToAdminSection(item[2]);
                else if (typeof T.open === "function") { T.close(); setTimeout(function () { T.open("restricted"); }, 120); }
            });
            grid.appendChild(tile);
        });

        box.appendChild(any ? grid : el("p", "oq-note", "Nothing is waiting."));

        box.appendChild(el("h3", "oq-at-h", "Quick actions"));
        const row = el("div", "oq-at-actions", "");
        if (roleCache.role === "admin") {
            row.appendChild(button("📣 Post announcement", "btn btn-outline", function () { show("announce"); }));
            row.appendChild(button("🔔 Send broadcast", "btn btn-outline", function () { show("broadcast"); }));
        }
        row.appendChild(button("👥 Find a user", "btn btn-outline", function () { show("users"); }));
        row.appendChild(button("🚨 Repeat offenders", "btn btn-outline", function () { show("offenders"); }));
        box.appendChild(row);

        if (roleCache.role === "admin") {
            box.appendChild(el("p", "oq-note",
                "Provider verification, role requests and the admin team are in the Admin Centre menu on the left."));
        } else {
            box.appendChild(el("p", "oq-note", "You are a moderator: you can handle reviews, banned words, reports and restrictions."));
        }
    };

    /* ---------- messaging status ---------- */

    views.messaging = async function (box) {

        const status = await call("admin_messaging_status");
        box.replaceChildren();

        const grid = el("div", "oq-at-grid", "");
        [["total_users", "People registered"], ["with_secure_chat", "Ready to receive messages"],
         ["without_secure_chat", "Not set up yet"]].forEach(function (item, i) {
            const tile = el("div", "oq-at-tile" + (i === 2 && Number(status[item[0]]) > 0 ? " hot" : ""), "");
            tile.appendChild(el("strong", "", String(status[item[0]])));
            tile.appendChild(el("span", "", item[1]));
            grid.appendChild(tile);
        });
        box.appendChild(grid);

        box.appendChild(el("p", "oq-note",
            "People who are not set up cannot receive new messages. They fix it by logging in once on their phone and tapping Dashboard, Messaging check, Repair messaging."));

        if (roleCache.role === "admin" && Number(status.without_secure_chat) > 0) {
            box.appendChild(button("🔔 Remind everyone who is not set up", "btn btn-gold oq-at-wide", async function () {
                if (!window.confirm("Send a reminder notification to " + status.without_secure_chat + " people?")) return;
                try { const n = await call("admin_notify_no_secure_chat"); say("Reminder sent to " + n + " people."); }
                catch (e) { say(friendly(e)); }
            }));
        }

        box.appendChild(el("h3", "oq-at-h", "Not set up yet"));
        const rows = await call("admin_users_without_secure_chat", { p_limit: 40 });
        if (!rows.length) { box.appendChild(el("p", "oq-note", "Everyone is ready. 🎉")); return; }
        rows.forEach(function (u) {
            box.appendChild(card(u.name, ["Joined " + when(u.joined) + (u.last_seen ? " · last seen " + when(u.last_seen) : " · never logged in")]));
        });
    };

    /* ---------- team: moderators ---------- */

    views.team = async function (box) {

        const search = input("Search a person to make moderator");
        const found = el("div", "oq-at-list", "");
        const list = el("div", "oq-at-list", "");

        async function loadTeam() {
            const rows = await call("admin_list_moderators");
            list.replaceChildren();
            if (!rows.length) { list.appendChild(el("p", "oq-note", "No moderators yet.")); return; }
            rows.forEach(function (m) {
                const c = card(m.name, ["Moderator since " + when(m.added_at)]);
                c.appendChild(button("Remove", "btn btn-danger", async function () {
                    try { await call("admin_set_moderator", { p_user_id: m.user_id, p_on: false }); loadTeam(); }
                    catch (e) { say(friendly(e)); }
                }));
                list.appendChild(c);
            });
        }

        async function run() {
            if (search.value.trim().length < 2) return;
            try {
                const rows = await call("admin_find_users", { p_q: search.value.trim(), p_limit: 8 });
                found.replaceChildren();
                rows.forEach(function (u) {
                    const row = el("button", "oq-at-row", "");
                    row.type = "button";
                    const text = el("span", "oq-at-rowtext", "");
                    text.appendChild(el("strong", "", u.name));
                    text.appendChild(el("small", "", u.email || ""));
                    row.append(text, el("span", "oq-at-go", "＋"));
                    row.addEventListener("click", async function () {
                        if (!window.confirm("Make " + u.name + " a moderator?")) return;
                        try { await call("admin_set_moderator", { p_user_id: u.user_id, p_on: true }); found.replaceChildren(); search.value = ""; say(u.name + " is now a moderator."); loadTeam(); }
                        catch (e) { say(friendly(e)); }
                    });
                    found.appendChild(row);
                });
            } catch (e) { say(friendly(e)); }
        }

        const wrap = el("div", "oq-at-searchrow", "");
        wrap.append(search, button("Search", "btn btn-gold", run));
        search.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); run(); } });

        box.replaceChildren(
            el("p", "oq-note", "Moderators can handle reviews, banned words, reports and restrictions. They cannot see emails, exports, broadcasts or the admin team."),
            wrap, found, el("h3", "oq-at-h", "Your moderators"), list);
        await loadTeam();
    };

    /* ---------- users ---------- */

    async function restrictDialog(userId, name, restricted, after) {
        if (restricted) {
            try { await call("admin_unban_user", { p_user_id: userId }); say(name + " can post again."); after(); }
            catch (e) { say(friendly(e)); }
            return;
        }
        const reason = await askAdminReason({
            title: "Restrict " + name + "?",
            message: "They will not be able to post or comment in the community.",
            confirmText: "Restrict", danger: true,
            quick: ["Spam", "Scam attempt", "Abusive language"], required: false
        });
        if (reason === null) return;
        try { await call("admin_ban_user", { p_user_id: userId, p_reason: reason || null }); say(name + " is restricted."); after(); }
        catch (e) { say(friendly(e)); }
    }

    async function userDetail(box, userId, back) {

        box.replaceChildren(el("p", "oq-note", "Loading…"));
        const d = await call("admin_user_overview", { p_user_id: userId });
        if (!d) { box.replaceChildren(el("p", "oq-note", "This user was not found.")); return; }

        box.replaceChildren();
        box.appendChild(button("← All users", "oq-at-back", back));

        const head = el("div", "oq-at-userhead", "");
        head.appendChild(el("h3", "", d.name || "Member"));
        if (d.email) head.appendChild(el("p", "oq-at-line", d.email));
        head.appendChild(el("p", "oq-at-line",
            "Joined " + (d.joined ? new Date(d.joined).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" }) : "—") +
            (d.last_seen ? " · last seen " + when(d.last_seen) : "")));
        if ((d.roles || []).length) head.appendChild(el("p", "oq-at-line", "Roles: " + d.roles.join(", ").replace(/_/g, " ")));
        if (d.restricted) head.appendChild(el("p", "oq-at-warn", "🚫 Restricted" + (d.restricted_reason ? ": " + d.restricted_reason : "")));
        box.appendChild(head);

        const stats = [
            ["Posts", d.posts], ["Comments", d.comments], ["Stories", d.stories], ["Groups", d.groups_owned],
            ["Requests made", d.requests_made], ["Requests received", d.requests_received],
            ["Reviews given", d.reviews_given], ["Reviews received", d.reviews_received],
            ["Rating", d.avg_rating ? "★ " + d.avg_rating : "—"],
            ["Reports against", d.reports_against], ["Flagged words", d.flagged_words]
        ];

        const grid = el("div", "oq-at-grid small", "");
        stats.forEach(function (s) {
            if (s[1] === null || s[1] === undefined) return;
            const tile = el("div", "oq-at-tile" + ((s[0] === "Reports against" || s[0] === "Flagged words") && Number(s[1]) > 0 ? " hot" : ""), "");
            tile.appendChild(el("strong", "", String(s[1])));
            tile.appendChild(el("span", "", s[0]));
            grid.appendChild(tile);
        });
        box.appendChild(grid);

        const actions = el("div", "oq-at-actions", "");
        actions.appendChild(button(d.restricted ? "✅ Allow posting again" : "🚫 Restrict", d.restricted ? "btn btn-outline" : "btn btn-danger",
            function () { restrictDialog(userId, d.name, d.restricted, function () { userDetail(box, userId, back); }); }));
        actions.appendChild(button("👤 Public profile", "btn btn-outline", function () {
            T.close();
            if (typeof window.oqOpenProfile === "function") setTimeout(function () { window.oqOpenProfile(userId, d.name); }, 120);
        }));
        actions.appendChild(button("💬 Message", "btn btn-outline", function () {
            T.close();
            if (typeof window.oqMessageUser === "function") setTimeout(function () { window.oqMessageUser(userId, d.name); }, 120);
        }));
        box.appendChild(actions);
    }

    views.users = async function (box) {

        const search = input("Search by name or email");
        const list = el("div", "oq-at-list", "");
        const detail = el("div", "", "");

        function showList() { detail.replaceChildren(); search.parentNode.classList.remove("hidden"); list.classList.remove("hidden"); }

        async function run() {
            list.replaceChildren(el("p", "oq-note", "Searching…"));
            try {
                const rows = await call("admin_find_users", { p_q: search.value.trim(), p_limit: 25 });
                list.replaceChildren();
                if (!rows.length) { list.appendChild(el("p", "oq-note", "No users found.")); return; }
                rows.forEach(function (u) {
                    const row = el("button", "oq-at-row", "");
                    row.type = "button";
                    const text = el("span", "oq-at-rowtext", "");
                    text.appendChild(el("strong", "", u.name));
                    text.appendChild(el("small", "", (u.email || "") + (u.is_restricted ? " · 🚫 restricted" : "")));
                    row.appendChild(text);
                    row.appendChild(el("span", "oq-at-go", "›"));
                    row.addEventListener("click", function () {
                        search.parentNode.classList.add("hidden");
                        list.classList.add("hidden");
                        userDetail(detail, u.user_id, showList).catch(function (e) { showError(detail, e, "Could not load this user."); });
                    });
                    list.appendChild(row);
                });
            } catch (e) { showError(list, e, "Search failed."); }
        }

        const wrap = el("div", "oq-at-searchrow", "");
        wrap.appendChild(search);
        wrap.appendChild(button("Search", "btn btn-gold", run));
        search.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); run(); } });

        box.replaceChildren(wrap, list, detail);
        await run();
    };

    /* ---------- reviews ---------- */

    views.reviews = async function (box) {

        let maxRating = 5;
        const chips = el("div", "oq-at-chips", "");
        const watch = el("div", "", "");
        const list = el("div", "oq-at-list", "");

        async function load() {
            list.replaceChildren(el("p", "oq-note", "Loading…"));
            try {
                const rows = await call("admin_list_reviews", { p_max_rating: maxRating, p_limit: 60 });
                list.replaceChildren();
                if (!rows.length) { list.appendChild(el("p", "oq-note", "No reviews here.")); return; }
                rows.forEach(function (r) {
                    const c = el("div", "oq-at-card", "");
                    c.appendChild(el("div", "oq-review-stars", "★".repeat(r.rating) + "☆".repeat(5 - r.rating)));
                    if (r.comment) c.appendChild(el("p", "", r.comment));
                    c.appendChild(el("small", "", r.reviewer_name + " → " + r.provider_name +
                        (r.service_title ? " · " + r.service_title : "") + " · " + when(r.created_at)));
                    c.appendChild(button("Remove review", "btn btn-danger", async function () {
                        const reason = await askAdminReason({
                            title: "Remove this review?", message: "It will disappear from the provider's rating.",
                            confirmText: "Remove", danger: true, quick: ["Fake review", "Abusive language", "Not about the service"]
                        });
                        if (reason === null) return;
                        try { await call("admin_delete_review", { p_id: r.id, p_reason: reason }); say("Review removed."); load(); loadWatch(); }
                        catch (e) { say(friendly(e)); }
                    }));
                    list.appendChild(c);
                });
            } catch (e) { showError(list, e, "Could not load reviews."); }
        }

        async function loadWatch() {
            try {
                const rows = await call("admin_flagged_providers");
                watch.replaceChildren();
                if (!rows.length) return;
                watch.appendChild(el("h3", "oq-at-h", "Providers to watch"));
                rows.forEach(function (p) {
                    const c = card(p.provider_name, ["★ " + p.avg_rating + " from " + p.review_count + " reviews · " + p.low_count + " low ratings"]);
                    c.classList.add("warn");
                    c.appendChild(button("Open", "btn btn-outline", function () {
                        T.close();
                        if (typeof window.oqOpenProfile === "function") setTimeout(function () { window.oqOpenProfile(p.provider_id, p.provider_name); }, 120);
                    }));
                    watch.appendChild(c);
                });
            } catch (e) { /* the list below shows the message */ }
        }

        [[5, "All"], [2, "1–2 stars"], [3, "Up to 3 stars"]].forEach(function (c) {
            const chip = el("button", "oq-at-chip" + (c[0] === maxRating ? " active" : ""), c[1]);
            chip.type = "button";
            chip.addEventListener("click", function () {
                maxRating = c[0];
                Array.prototype.forEach.call(chips.children, function (x) { x.classList.toggle("active", x === chip); });
                load();
            });
            chips.appendChild(chip);
        });

        box.replaceChildren(watch, chips, list);
        loadWatch();
        await load();
    };

    /* ---------- announcements ---------- */

    views.announce = async function (box) {

        const title = input("Title (for example: Maintenance tonight)");
        title.maxLength = 80;
        const text = area("Message (optional)", 300);
        const kind = select([["info", "ℹ️ Information"], ["warning", "⚠️ Warning"], ["success", "✅ Good news"]]);
        const days = select([["1", "1 day"], ["3", "3 days"], ["7", "7 days"], ["30", "30 days"], ["0", "Until I switch it off"]]);
        days.value = "7";
        const list = el("div", "oq-at-list", "");

        async function load() {
            try {
                const rows = await call("admin_list_announcements");
                list.replaceChildren();
                if (!rows.length) { list.appendChild(el("p", "oq-note", "No announcements yet.")); return; }
                rows.forEach(function (a) {
                    const live = a.is_active && (!a.expires_at || new Date(a.expires_at) > new Date());
                    const c = card(a.title, [a.body, (live ? "🟢 Showing now" : "⚪ Not showing") + " · " + when(a.created_at)]);
                    c.appendChild(button(a.is_active ? "Switch off" : "Switch on", "btn btn-outline", async function () {
                        try { await call("admin_announcement_toggle", { p_id: a.id, p_active: !a.is_active }); load(); if (window.OqAnnounce) window.OqAnnounce.refresh(); }
                        catch (e) { say(friendly(e)); }
                    }));
                    c.appendChild(button("Delete", "btn btn-danger", async function () {
                        try { await call("admin_announcement_delete", { p_id: a.id }); load(); if (window.OqAnnounce) window.OqAnnounce.refresh(); }
                        catch (e) { say(friendly(e)); }
                    }));
                    list.appendChild(c);
                });
            } catch (e) { showError(list, e, "Could not load announcements."); }
        }

        const post = button("Post announcement", "btn btn-gold oq-at-wide", async function () {
            try {
                await call("admin_announcement_save", {
                    p_title: title.value, p_body: text.value, p_kind: kind.value, p_days: Number(days.value)
                });
                title.value = ""; text.value = "";
                say("Announcement is live.");
                load();
                if (window.OqAnnounce) window.OqAnnounce.refresh();
            } catch (e) { say(isMissing(e) ? "Run oqavira-admin-tools.sql first." : friendly(e)); }
        });

        box.replaceChildren(
            el("p", "oq-note", "Shows as a banner at the top of OQAVIRA for everyone, even before they log in."),
            labelled("Title", title), labelled("Message", text), labelled("Style", kind), labelled("Show for", days), post,
            el("h3", "oq-at-h", "Your announcements"), list);
        await load();
    };

    /* ---------- broadcast ---------- */

    views.broadcast = async function (box) {

        const title = input("Title");
        title.maxLength = 80;
        const text = area("Message (300 characters at most)", 300);
        const audience = select([
            ["all", "Everyone"], ["customer", "Customers"], ["job_seeker", "Job seekers"],
            ["service_provider", "Service providers"], ["employer", "Employers"], ["business_owner", "Business owners"]
        ]);
        const list = el("div", "oq-at-list", "");

        async function load() {
            try {
                const rows = await call("admin_list_broadcasts");
                list.replaceChildren();
                if (!rows.length) { list.appendChild(el("p", "oq-note", "Nothing sent yet.")); return; }
                rows.forEach(function (b) {
                    list.appendChild(card(b.title, [b.body, "To " + b.audience.replace(/_/g, " ") + " · " + b.sent_count + " people · " + when(b.created_at)]));
                });
            } catch (e) { showError(list, e, "Could not load the history."); }
        }

        const send = button("Send notification", "btn btn-gold oq-at-wide", async function () {
            if (!window.confirm("Send this to " + audience.options[audience.selectedIndex].text.toLowerCase() + "? It cannot be taken back.")) return;
            try {
                const n = await call("admin_broadcast", { p_title: title.value, p_body: text.value, p_audience: audience.value });
                title.value = ""; text.value = "";
                say("Sent to " + n + " people.");
                load();
            } catch (e) { say(isMissing(e) ? "Run oqavira-admin-tools.sql first." : friendly(e)); }
        });

        box.replaceChildren(
            el("p", "oq-note", "People see it in their 🔔 notifications. You can send 5 a day."),
            labelled("Send to", audience), labelled("Title", title), labelled("Message", text), send,
            el("h3", "oq-at-h", "Sent before"), list);
        await load();
    };

    /* ---------- banned words ---------- */

    views.words = async function (box) {

        const word = input("Word or phrase");
        word.maxLength = 40;
        const action = select([["block", "Block the post"], ["flag", "Allow, but tell me"]]);
        const flagged = el("div", "oq-at-list", "");
        const list = el("div", "oq-at-list", "");

        async function loadWords() {
            try {
                const rows = await call("admin_list_banned_words");
                list.replaceChildren();
                if (!rows.length) { list.appendChild(el("p", "oq-note", "No words yet. Try “send money first”.")); return; }
                const wrap = el("div", "oq-at-chips", "");
                rows.forEach(function (w) {
                    const chip = el("button", "oq-at-chip word" + (w.action === "block" ? " block" : ""), w.word + "  ✕");
                    chip.type = "button";
                    chip.title = (w.action === "block" ? "Blocks the post" : "Flags the post") + " — tap to remove";
                    chip.addEventListener("click", async function () {
                        try { await call("admin_remove_banned_word", { p_id: w.id }); loadWords(); }
                        catch (e) { say(friendly(e)); }
                    });
                    wrap.appendChild(chip);
                });
                list.appendChild(wrap);
                list.appendChild(el("small", "oq-note", "Red = blocked, gold = flagged for you. Tap a word to remove it."));
            } catch (e) { showError(list, e, "Could not load the list."); }
        }

        async function loadFlagged() {
            try {
                const rows = await call("admin_list_flagged", { p_limit: 40 });
                flagged.replaceChildren();
                if (!rows.length) { flagged.appendChild(el("p", "oq-note", "Nothing flagged.")); return; }
                rows.forEach(function (f) {
                    const c = card(f.user_name + " · " + f.content_type, ["Word: “" + f.word + "”", f.snippet, when(f.created_at)]);
                    c.appendChild(button("Mark as checked", "btn btn-outline", async function () {
                        try { await call("admin_resolve_flagged", { p_id: f.id }); loadFlagged(); }
                        catch (e) { say(friendly(e)); }
                    }));
                    flagged.appendChild(c);
                });
            } catch (e) { flagged.replaceChildren(); }
        }

        const add = button("Add to list", "btn btn-gold oq-at-wide", async function () {
            try {
                await call("admin_add_banned_word", { p_word: word.value, p_action: action.value });
                word.value = "";
                loadWords();
            } catch (e) { say(isMissing(e) ? "Run oqavira-admin-tools.sql first." : friendly(e)); }
        });

        box.replaceChildren(
            el("p", "oq-note", "Posts, comments, stories and group names are checked. Admins are never blocked."),
            labelled("Word or phrase", word), labelled("What to do", action), add,
            el("h3", "oq-at-h", "Your list"), list,
            el("h3", "oq-at-h", "Flagged for you"), flagged);
        await loadWords();
        loadFlagged();
    };

    /* ---------- reports about people ---------- */

    views.userreports = async function (box) {

        let status = "open";
        const chips = el("div", "oq-at-chips", "");
        const list = el("div", "oq-at-list", "");

        async function load() {
            list.replaceChildren(el("p", "oq-note", "Loading…"));
            try {
                const rows = await call("admin_list_user_reports", { p_status: status });
                list.replaceChildren();
                if (!rows.length) { list.appendChild(el("p", "oq-note", status === "open" ? "No open reports about people. 🎉" : "Nothing here.")); return; }
                rows.forEach(function (r) {
                    const c = card(r.reported_name, [
                        "Reason: " + r.reason + (r.details && r.details !== r.reason ? " — " + r.details : ""),
                        "Reported by " + r.reporter_name + " · " + when(r.created_at),
                        r.report_count + " report" + (Number(r.report_count) === 1 ? "" : "s") + " about this person" + (r.is_restricted ? " · 🚫 restricted" : "")
                    ]);
                    if (Number(r.report_count) > 1) c.classList.add("warn");
                    if (status === "open") {
                        if (!r.is_restricted) c.appendChild(button("Restrict", "btn btn-danger", async function () {
                            try { await call("admin_resolve_user_report", { p_id: r.id, p_action: "restrict" }); say(r.reported_name + " is restricted."); load(); }
                            catch (e) { say(friendly(e)); }
                        }));
                        c.appendChild(button("Mark as checked", "btn btn-outline", async function () {
                            try { await call("admin_resolve_user_report", { p_id: r.id, p_action: "checked" }); load(); }
                            catch (e) { say(friendly(e)); }
                        }));
                        c.appendChild(button("Dismiss", "btn btn-outline", async function () {
                            try { await call("admin_resolve_user_report", { p_id: r.id, p_action: "dismiss" }); load(); }
                            catch (e) { say(friendly(e)); }
                        }));
                    }
                    c.appendChild(button("Public profile", "btn btn-outline", function () {
                        T.close();
                        if (typeof window.oqOpenProfile === "function") setTimeout(function () { window.oqOpenProfile(r.reported_id, r.reported_name); }, 120);
                    }));
                    list.appendChild(c);
                });
            } catch (e) { showError(list, e, "Could not load the reports."); }
        }

        [["open", "Open"], ["checked", "Checked"], ["dismissed", "Dismissed"]].forEach(function (c) {
            const chip = el("button", "oq-at-chip" + (c[0] === status ? " active" : ""), c[1]);
            chip.type = "button";
            chip.addEventListener("click", function () {
                status = c[0];
                Array.prototype.forEach.call(chips.children, function (x) { x.classList.toggle("active", x === chip); });
                load();
            });
            chips.appendChild(chip);
        });

        box.replaceChildren(
            el("p", "oq-note", "Reports members sent about other people from chats and profiles. Private messages are encrypted, so reports describe behaviour, not message text."),
            chips, list);
        await load();
    };

    /* ---------- repeat offenders ---------- */

    views.offenders = async function (box) {

        let min = 2;
        const chips = el("div", "oq-at-chips", "");
        const list = el("div", "oq-at-list", "");

        async function load() {
            list.replaceChildren(el("p", "oq-note", "Loading…"));
            try {
                const rows = await call("admin_repeat_offenders", { p_min: min });
                list.replaceChildren();
                if (!rows.length) { list.appendChild(el("p", "oq-note", "Nobody has " + min + " or more reports in the last 90 days. 🎉")); return; }
                rows.forEach(function (u) {
                    const c = card(u.user_name, [u.report_count + " reports or flags · last " + when(u.last_report) + (u.is_restricted ? " · 🚫 restricted" : "")]);
                    c.classList.add("warn");
                    if (!u.is_restricted) {
                        c.appendChild(button("Restrict", "btn btn-danger", function () { restrictDialog(u.user_id, u.user_name, false, load); }));
                    }
                    c.appendChild(button("Public profile", "btn btn-outline", function () {
                        T.close();
                        if (typeof window.oqOpenProfile === "function") setTimeout(function () { window.oqOpenProfile(u.user_id, u.user_name); }, 120);
                    }));
                    list.appendChild(c);
                });
            } catch (e) { showError(list, e, "Could not load the list."); }
        }

        [[2, "2 or more"], [3, "3 or more"], [5, "5 or more"]].forEach(function (c) {
            const chip = el("button", "oq-at-chip" + (c[0] === min ? " active" : ""), c[1]);
            chip.type = "button";
            chip.addEventListener("click", function () {
                min = c[0];
                Array.prototype.forEach.call(chips.children, function (x) { x.classList.toggle("active", x === chip); });
                load();
            });
            chips.appendChild(chip);
        });

        box.replaceChildren(
            el("p", "oq-note", "People whose posts, stories, services and groups were reported, or caught by the banned words list, in the last 90 days."),
            chips, list);
        await load();
    };

    /* ---------- activity ---------- */

    const LABELS = {
        user_report_restrict: "restricted a reported person", user_report_dismiss: "dismissed a report about a person",
        user_report_checked: "checked a report about a person", moderator_add: "added a moderator", moderator_remove: "removed a moderator",
        restrict_user: "restricted", unrestrict_user: "allowed posting again", pin_post: "pinned a post",
        unpin_post: "unpinned a post", delete_post: "deleted a post", delete_review: "removed a review",
        announcement_post: "posted an announcement", announcement_on: "switched an announcement on",
        announcement_off: "switched an announcement off", announcement_delete: "deleted an announcement",
        broadcast: "sent a broadcast", banned_word_add: "added a banned word", banned_word_remove: "removed a banned word",
        export_users: "exported users", export_bookings: "exported requests", export_reviews: "exported reviews", export_reports: "exported reports"
    };

    views.activity = async function (box) {

        let rows = [];
        let found = false;

        try {
            const mine = await call("admin_activity_list", { p_limit: 80 });
            found = true;
            mine.forEach(function (r) {
                rows.push({ at: r.created_at, who: r.admin_name, what: LABELS[r.action] || String(r.action).replace(/_/g, " "), detail: r.detail });
            });
        } catch (e) { if (!isMissing(e)) throw e; }

        try {
            const old = await call("admin_list_audit");
            found = true;
            const names = (typeof ADM_ACTION_LABELS !== "undefined") ? ADM_ACTION_LABELS : {};
            (old || []).forEach(function (r) {
                rows.push({
                    at: r.created_at, adminId: r.admin_id, who: "Admin",
                    what: names[r.action] || String(r.action || "").replace(/_/g, " "), detail: r.reason
                });
            });
        } catch (e) { /* the older log may not exist */ }

        if (!found) { box.replaceChildren(missingNote()); return; }

        rows.sort(function (a, b) { return new Date(b.at) - new Date(a.at); });
        rows = rows.slice(0, 100);

        box.replaceChildren();
        if (!rows.length) { box.appendChild(el("p", "oq-note", "No admin activity yet.")); return; }

        rows.forEach(function (r) {
            const row = el("div", "adm-audit-row", "");
            const who = el("strong", "", r.who || "Admin");
            row.append(who, el("span", "", " " + r.what + (r.detail ? " — " + r.detail : "")), el("small", "", when(r.at)));
            if (r.adminId && typeof admName === "function") admName(r.adminId).then(function (n) { who.textContent = n; });
            box.appendChild(row);
        });
    };

    /* ---------- export ---------- */

    views.export = async function (box) {

        box.replaceChildren(el("p", "oq-note",
            "Downloads a spreadsheet file (CSV) you can open in Excel or Google Sheets. Up to 5,000 rows. Exports are written to the activity log."));

        [
            ["users", "👥 Users", "Name, email, joined date, last seen"],
            ["bookings", "📋 Service requests", "Every request and its status"],
            ["reviews", "⭐ Reviews", "All ratings and comments"],
            ["reports", "🚩 Reports", "All reports and reasons"]
        ].forEach(function (item) {
            const c = card(item[1], [item[2]]);
            c.appendChild(button("Download CSV", "btn btn-outline", async function () {
                try {
                    const rows = await call("admin_export", { p_kind: item[0] });
                    downloadCsv("oqavira-" + item[0] + "-" + new Date().toISOString().slice(0, 10) + ".csv", rows || []);
                } catch (e) { say(isMissing(e) ? "Run oqavira-admin-tools.sql first." : friendly(e)); }
            }));
            box.appendChild(c);
        });
    };

    /* ---------- entry points (admins only) ---------- */

    async function addEntry() {

        const grid = document.querySelector("#dashboard .dashboard-grid");
        const adminCard = document.getElementById("oqAdminCard");

        if (grid && !adminCard && !document.getElementById("oqAdminToolsCard") && !addEntry.busy) {
            addEntry.busy = true;
            const role = await staffRole();
            addEntry.busy = false;
            if (role === "moderator" && !document.getElementById("oqAdminToolsCard")) {
                const node = el("article", "dashboard-card", "");
                node.id = "oqAdminToolsCard";
                node.appendChild(el("h3", "", "🛡️ Moderator tools"));
                node.appendChild(el("p", "", "Reviews, banned words, reports and restrictions."));
                node.appendChild(button("Open Moderator tools", "btn btn-gold", function () { T.open("admintools"); }));
                grid.insertBefore(node, grid.firstChild);
            }
        }

        if (grid && adminCard && !document.getElementById("oqAdminToolsCard")) {
            const node = el("article", "dashboard-card", "");
            node.id = "oqAdminToolsCard";
            node.appendChild(el("h3", "", "🧰 Admin tools"));
            node.appendChild(el("p", "", "Users, reviews, announcements, broadcast, banned words and exports."));
            node.appendChild(button("Open Admin tools", "btn btn-gold", function () { T.open("admintools"); }));
            grid.insertBefore(node, adminCard.nextSibling);
        }

        const nav = document.getElementById("adminNav");
        if (nav && !document.getElementById("oqAdminToolsLink")) {
            const link = el("a", "admin-nav-link", "🧰 Admin tools");
            link.id = "oqAdminToolsLink";
            link.href = "#";
            link.addEventListener("click", function (event) { event.preventDefault(); T.open("admintools"); });
            nav.appendChild(link);
        }
    }

    setInterval(addEntry, 2000);
    addEntry();

    /* ---------- announcement banner (everyone) ---------- */

    let bannerBox = null;

    function dismissed() {
        try { return JSON.parse(localStorage.getItem("oqDismissedNotices") || "[]"); } catch (e) { return []; }
    }

    async function paintBanner() {

        let rows = [];
        try {
            const result = await supabaseClient.rpc("announcements_active");
            if (result.error) return;
            rows = result.data || [];
        } catch (e) { return; }

        const hidden = dismissed();
        rows = rows.filter(function (r) { return hidden.indexOf(r.id) < 0; });

        if (!bannerBox) {
            bannerBox = el("div", "oq-notice-wrap", "");
            document.body.insertBefore(bannerBox, document.body.firstChild);
        }

        bannerBox.replaceChildren();

        rows.forEach(function (r) {
            const note = el("div", "oq-notice " + (r.kind || "info"), "");
            const text = el("div", "oq-notice-text", "");
            text.appendChild(el("strong", "", r.title));
            if (r.body) text.appendChild(el("span", "", r.body));
            const close = el("button", "oq-notice-close", "✕");
            close.type = "button";
            close.setAttribute("aria-label", "Dismiss");
            close.addEventListener("click", function () {
                const list = dismissed();
                list.push(r.id);
                try { localStorage.setItem("oqDismissedNotices", JSON.stringify(list.slice(-30))); } catch (e) { /* fine */ }
                note.remove();
            });
            note.append(text, close);
            bannerBox.appendChild(note);
        });
    }

    window.OqAnnounce = { refresh: paintBanner };

    setTimeout(paintBanner, 1200);
    setInterval(paintBanner, 10 * 60 * 1000);

})();


/* =========================================================
   OQAVIRA THEME
   White and gold (default) or Navy (like the Admin Centre).
   The choice is remembered on this phone.
   ========================================================= */
(function () {

    const KEY = "oqTheme";

    function current() {
        return document.documentElement.getAttribute("data-theme") === "navy" ? "navy" : "gold";
    }

    function apply(theme) {

        if (theme === "navy") document.documentElement.setAttribute("data-theme", "navy");
        else document.documentElement.removeAttribute("data-theme");

        try { localStorage.setItem(KEY, theme); } catch (e) { /* private mode */ }

        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute("content", theme === "navy" ? "#071a31" : "#0b1f3a");

        refresh();
    }

    function toggle() { apply(current() === "navy" ? "gold" : "navy"); }

    function refresh() {

        const navy = current() === "navy";

        document.querySelectorAll(".oq-theme-btn").forEach(function (b) {
            b.textContent = navy ? "☀️" : "🌙";
            b.title = navy ? "Switch to white and gold" : "Switch to navy";
            b.setAttribute("aria-label", b.title);
        });

        document.querySelectorAll(".oq-theme-choice").forEach(function (b) {
            b.classList.toggle("on", b.dataset.theme === current());
        });
    }

    function makeButton() {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "oq-theme-btn";
        b.addEventListener("click", toggle);
        return b;
    }

    function place(host, before) {
        if (!host || host.querySelector(":scope > .oq-theme-btn")) return;
        const b = makeButton();
        if (before && before.parentNode === host) host.insertBefore(b, before);
        else host.appendChild(b);
    }

    function addAppearance() {

        const panel = document.getElementById("profilePanel");
        if (!panel || panel.querySelector(".profile-appearance")) return;

        const box = document.createElement("div");
        box.className = "profile-appearance";

        const title = document.createElement("h3");
        title.textContent = "Appearance";
        box.appendChild(title);

        const row = document.createElement("div");
        row.className = "profile-appearance-row";

        [["gold", "☀️ White and gold"], ["navy", "🌙 Navy"]].forEach(function (item) {
            const b = document.createElement("button");
            b.type = "button";
            b.className = "oq-theme-choice";
            b.dataset.theme = item[0];
            b.textContent = item[1];
            b.addEventListener("click", function () { apply(item[0]); });
            row.appendChild(b);
        });

        box.appendChild(row);

        const anchor = panel.querySelector(".role-management");
        if (anchor) panel.insertBefore(box, anchor);
        else panel.appendChild(box);
    }

    function boot() {

        place(document.querySelector(".header .header-actions"), document.getElementById("loginNavBtn"));
        place(document.querySelector("#dashboard .dashboard-welcome"));

        const adminBar = document.querySelector("#adminDashboard .admin-topbar-actions");
        if (adminBar) place(adminBar, document.getElementById("adminBackBtn"));

        addAppearance();
        refresh();
    }

    window.OqTheme = { apply: apply, toggle: toggle, current: current };

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();

    setInterval(boot, 2000);

})();


/* =========================================================
   OQAVIRA INSTALL AS APP
   Registers the service worker and offers an Install banner.
   ========================================================= */
(function () {

    const DISMISS_KEY = "oq_install_dismissed_v1";

    const isHttp = location.protocol === "http:" || location.protocol === "https:";

    if (isHttp && "serviceWorker" in navigator) {
        window.addEventListener("load", function () {
            navigator.serviceWorker.register("sw.js").catch(function (error) {
                console.warn("Service worker not registered:", error);
            });
        });
    }

    function dismissed() {
        try { return localStorage.getItem(DISMISS_KEY) === "1"; } catch (e) { return false; }
    }

    function remember() {
        try { localStorage.setItem(DISMISS_KEY, "1"); } catch (e) { /* ignore */ }
    }

    function alreadyInstalled() {
        return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
            window.navigator.standalone === true;
    }

    function banner(message, buttonText, onInstall) {

        if (document.querySelector(".oq-install")) return;

        const box = document.createElement("div");
        box.className = "oq-install";
        box.setAttribute("role", "region");
        box.setAttribute("aria-label", "Install OQAVIRA");

        const text = document.createElement("p");
        text.textContent = message;
        box.appendChild(text);

        if (buttonText) {
            const yes = document.createElement("button");
            yes.type = "button";
            yes.className = "oq-install-yes";
            yes.textContent = buttonText;
            yes.addEventListener("click", function () {
                box.remove();
                onInstall();
            });
            box.appendChild(yes);
        }

        const no = document.createElement("button");
        no.type = "button";
        no.className = "oq-install-no";
        no.textContent = buttonText ? "Not now" : "OK";
        no.addEventListener("click", function () {
            remember();
            box.remove();
        });
        box.appendChild(no);

        document.body.appendChild(box);
    }

    /* Android / desktop Chrome */
    window.addEventListener("beforeinstallprompt", function (event) {

        event.preventDefault();
        if (dismissed() || alreadyInstalled()) return;

        banner("Install OQAVIRA on your phone for faster access.", "Install", function () {
            event.prompt();
            event.userChoice.finally(remember);
        });
    });

    window.addEventListener("appinstalled", function () {
        remember();
        const box = document.querySelector(".oq-install");
        if (box) box.remove();
    });

    /* iPhone / iPad Safari has no install event, so show a hint once */
    const ua = navigator.userAgent || "";
    const isIos = /iphone|ipad|ipod/i.test(ua);
    const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);

    if (isIos && isSafari && !alreadyInstalled() && !dismissed()) {
        window.addEventListener("load", function () {
            setTimeout(function () {
                banner("To install OQAVIRA, tap the Share button, then \"Add to Home Screen\".", "", null);
            }, 4000);
        });
    }

})();


/* =========================================================
   OQAVIRA PROVIDER DASHBOARD
   A simple overview for service providers: requests, rating,
   profile views and how complete the profile is.
   ========================================================= */
(function () {

    const T = window.OqTools;
    if (!T) return;

    const el = T.el;

    function when(iso) {
        try { return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" }); }
        catch (e) { return ""; }
    }

    let myId = null;

    async function load() {
        const result = await supabaseClient.rpc("provider_dashboard");
        if (result.error) throw result.error;
        return result.data;
    }

    function tile(number, label, hot) {
        const t = el("div", "oq-at-tile" + (hot ? " hot" : ""), "");
        t.appendChild(el("strong", "", String(number)));
        t.appendChild(el("span", "", label));
        return t;
    }

    const STATUS = { pending: "New", accepted: "Accepted", in_progress: "In progress", completed: "Completed", cancelled: "Cancelled", rejected: "Declined" };

    T.register("provider", {
        title: "My business overview",
        tagline: "How you are doing on OQAVIRA",
        open: async function (body) {

            body.replaceChildren(el("p", "oq-note", "Loading…"));

            let d;
            try { d = await load(); }
            catch (error) {
                const missing = error && /PGRST202|42883|Could not find|does not exist/i.test(String(error.code) + String(error.message));
                body.replaceChildren(el("p", "oq-note", missing
                    ? "Run oqavira-admin-tools.sql in Supabase to switch this on." : "Could not load this right now."));
                return;
            }

            body.replaceChildren();

            const grid = el("div", "oq-at-grid small", "");
            grid.append(
                tile(d.requests_pending, "New requests", Number(d.requests_pending) > 0),
                tile(d.requests_active, "In progress"),
                tile(d.requests_completed, "Completed"),
                tile(d.rating ? "★ " + d.rating : "—", d.rating_count ? d.rating_count + " reviews" : "No reviews yet"),
                tile(d.views_7d, "Profile views (7 days)"),
                tile(d.views_30d, "Profile views (30 days)")
            );
            body.appendChild(grid);

            const progress = el("div", "oq-at-card", "");
            progress.appendChild(el("strong", "", "Profile strength: " + d.completeness + "%"));
            const bar = el("div", "oq-progress", "");
            const fill = el("span", "", "");
            fill.style.width = Math.max(4, Number(d.completeness)) + "%";
            bar.appendChild(fill);
            progress.appendChild(bar);
            if ((d.missing || []).length) {
                const list = el("ul", "oq-at-todo", "");
                d.missing.forEach(function (m) { list.appendChild(el("li", "", m)); });
                progress.appendChild(list);
            } else {
                progress.appendChild(el("p", "oq-at-line", "Your profile is complete. Well done! 🎉"));
            }
            body.appendChild(progress);

            body.appendChild(el("h3", "oq-at-h", "Latest requests"));
            if (!(d.recent || []).length) {
                body.appendChild(el("p", "oq-note", "No requests yet. A complete profile and a verified service bring more."));
            } else {
                d.recent.forEach(function (r) {
                    const c = el("div", "oq-at-card", "");
                    c.appendChild(el("strong", "", r.service_title || "Service request"));
                    c.appendChild(el("p", "oq-at-line", r.customer_name + " · " + when(r.created_at) + " · " + (STATUS[r.status] || r.status)));
                    body.appendChild(c);
                });
            }

            const actions = el("div", "oq-at-actions", "");
            if (myId && typeof window.oqOpenProfile === "function") {
                const view = el("button", "btn btn-outline", "👤 See my public profile");
                view.type = "button";
                view.addEventListener("click", function () { T.close(); setTimeout(function () { window.oqOpenProfile(myId, ""); }, 120); });
                actions.appendChild(view);
            }
            body.appendChild(actions);
        }
    });

    let checkedFor = null;

    async function addCard() {

        if (document.getElementById("oqProviderCard")) return;

        const grid = document.querySelector("#dashboard .dashboard-grid");
        if (!grid) return;

        let id = null;
        try {
            const auth = await supabaseClient.auth.getSession();
            id = auth && auth.data && auth.data.session && auth.data.session.user && auth.data.session.user.id;
        } catch (e) { return; }

        if (!id || checkedFor === id) return;
        checkedFor = id;
        myId = id;

        try {
            const d = await load();
            if (!d || !d.is_provider || document.getElementById("oqProviderCard")) return;

            const card = el("article", "dashboard-card", "");
            card.id = "oqProviderCard";
            card.appendChild(el("div", "division-icon", "📈"));
            card.appendChild(el("h3", "", "My business overview"));
            card.appendChild(el("p", "", Number(d.requests_pending) > 0
                ? d.requests_pending + " new request" + (Number(d.requests_pending) === 1 ? "" : "s") + " waiting for you."
                : "Requests, rating, profile views and profile strength."));
            const open = el("button", "btn btn-gold", "Open overview");
            open.type = "button";
            open.addEventListener("click", function () { T.open("provider"); });
            card.appendChild(open);

            const anchor = document.getElementById("oqAdminToolsCard") || document.getElementById("oqAdminCard");
            grid.insertBefore(card, anchor ? anchor.nextSibling : grid.firstChild);
        } catch (e) { /* SQL not run yet: no card */ }
    }

    setInterval(addCard, 2500);
    setTimeout(addCard, 800);

})();


/* =========================================================
   OQAVIRA BLOCK AND REPORT PEOPLE
   Menu inside chats, buttons on profiles and a Blocked people list.
   Needs oqavira-safety-plus.sql.
   ========================================================= */
(function () {

    const T = window.OqTools;
    if (!T) return;

    const el = T.el;

    function isMissing(error) {
        return !!error && /PGRST202|42883|Could not find|does not exist/i.test(String(error.code) + " " + String(error.message));
    }

    function friendly(error, fallback) {
        const text = String((error && error.message) || "");
        if (isMissing(error)) return "This needs oqavira-safety-plus.sql to be run in Supabase.";
        return /^OQAVIRA:/.test(text) ? text.replace(/^OQAVIRA:\s*/, "") : (fallback || "Something went wrong.");
    }

    async function stateOf(userId) {
        const result = await supabaseClient.rpc("can_message_user", { p_user_id: userId });
        return result.error ? "ok" : result.data;
    }

    async function toggleBlock(userId, name, done) {

        const state = await stateOf(userId);

        if (state === "i_blocked") {
            const r = await supabaseClient.rpc("unblock_user", { p_user_id: userId });
            if (r.error) { T.toast(friendly(r.error)); return; }
            T.toast((name || "This person") + " is unblocked.");
            if (done) done("ok");
            return;
        }

        if (!window.confirm("Block " + (name || "this person") + "?\n\nThey will not be able to message you, and you will not see each other's posts or comments. They are not told.")) return;

        const r = await supabaseClient.rpc("block_user", { p_user_id: userId });
        if (r.error) { T.toast(friendly(r.error)); return; }
        T.toast((name || "This person") + " is blocked.");
        if (done) done("i_blocked");
    }

    async function reportPerson(userId, name) {

        const reason = await askAdminReason({
            title: "Report " + (name || "this person"),
            message: "Private messages are encrypted, so we cannot read them. Tell us what this person did.",
            confirmText: "Send report",
            danger: true,
            placeholder: "What happened?",
            quick: ["Scam or fraud", "Harassment", "Fake account", "Inappropriate behaviour"]
        });

        if (reason === null) return;

        const r = await supabaseClient.rpc("report_user", {
            p_user_id: userId, p_reason: reason.slice(0, 40), p_details: reason
        });

        if (r.error) { T.toast(friendly(r.error, "Could not send the report.")); return; }
        T.toast(r.data === false ? "You already reported this person." : "Thank you. The OQAVIRA team will look at it.");
    }

    /* ----- buttons under a profile ----- */

    window.oqPersonTools = function (userId, name) {

        const row = el("div", "oq-prof-more", "");

        const block = el("button", "oq-btn", "🚫 Block");
        block.type = "button";
        block.addEventListener("click", function () {
            toggleBlock(userId, name, function (state) { block.textContent = state === "i_blocked" ? "✅ Unblock" : "🚫 Block"; });
        });

        const report = el("button", "oq-btn", "🚩 Report");
        report.type = "button";
        report.addEventListener("click", function () { reportPerson(userId, name); });

        row.append(block, report);

        stateOf(userId).then(function (state) { if (state === "i_blocked") block.textContent = "✅ Unblock"; });

        return row;
    };

    /* ----- menu in the chat header ----- */

    function guardComposer(blocked, userId, name) {

        const win = document.getElementById("privateChatWindow");
        if (!win) return;

        const form = win.querySelector(".oq-demo-send-form");
        const old = win.querySelector(".oq-blocked-note");
        if (old) old.remove();

        if (form) form.style.display = blocked ? "none" : "";

        if (blocked && form) {
            const note = el("div", "oq-blocked-note", "");
            note.appendChild(el("span", "", "You blocked " + (name || "this person") + "."));
            const undo = el("button", "oq-btn oq-btn-gold", "Unblock");
            undo.type = "button";
            undo.addEventListener("click", function () { toggleBlock(userId, name, function () { guardComposer(false, userId, name); }); });
            note.appendChild(undo);
            form.parentNode.insertBefore(note, form);
        }
    }

    window.oqChatMenu = function (userId, name) {

        const wrap = el("div", "oq-chat-more-wrap", "");
        const button = el("button", "oq-chat-more", "⋮");
        button.type = "button";
        button.setAttribute("aria-label", "More");

        const menu = el("div", "oq-chat-menu hidden", "");
        wrap.append(button, menu);

        let blocked = false;

        function item(label, run) {
            const b = el("button", "", label);
            b.type = "button";
            b.addEventListener("click", function () { menu.classList.add("hidden"); run(); });
            return b;
        }

        function build() {
            menu.replaceChildren(
                item("👤 View profile", function () {
                    if (typeof window.oqOpenProfile === "function") window.oqOpenProfile(userId, name);
                }),
                item("🔍 Search", function () { if (window.oqChatSearch) window.oqChatSearch(); }),
                item(blocked ? "✅ Unblock" : "🚫 Block", function () {
                    toggleBlock(userId, name, function (state) { blocked = state === "i_blocked"; guardComposer(blocked, userId, name); });
                }),
                item("🚩 Report", function () { reportPerson(userId, name); })
            );
        }

        build();

        button.addEventListener("click", function (event) {
            event.stopPropagation();
            build();
            menu.classList.toggle("hidden");
        });
        document.addEventListener("click", function () { menu.classList.add("hidden"); });

        stateOf(userId).then(function (state) {
            blocked = state === "i_blocked";
            if (blocked) setTimeout(function () { guardComposer(true, userId, name); }, 150);
        });

        return wrap;
    };

    /* ----- Blocked people screen ----- */

    T.register("blocked", {
        title: "Blocked people",
        tagline: "They cannot message you or see your posts",
        open: async function (body) {

            body.replaceChildren(el("p", "oq-note", "Loading…"));
            const r = await supabaseClient.rpc("my_blocks");

            if (r.error) { body.replaceChildren(el("p", "oq-note", friendly(r.error, "Could not load this list."))); return; }
            if (!r.data.length) { body.replaceChildren(el("p", "oq-note", "You have not blocked anyone.")); return; }

            body.replaceChildren();
            r.data.forEach(function (row) {
                const card = el("div", "oq-at-card", "");
                card.appendChild(el("strong", "", row.name));
                const undo = el("button", "btn btn-outline", "Unblock");
                undo.type = "button";
                undo.addEventListener("click", async function () {
                    const x = await supabaseClient.rpc("unblock_user", { p_user_id: row.user_id });
                    if (x.error) { T.toast(friendly(x.error)); return; }
                    card.remove();
                });
                card.appendChild(undo);
                body.appendChild(card);
            });
        }
    });

    /* entry in My Profile */
    function addEntry() {

        const panel = document.getElementById("profilePanel");
        if (!panel || panel.querySelector(".profile-blocked")) return;

        const box = el("div", "oq-privacy-box profile-blocked", "");
        box.appendChild(el("h3", "", "Privacy"));
        const open = el("button", "btn btn-outline", "🚫 Blocked people");
        open.type = "button";
        open.addEventListener("click", function () { T.open("blocked"); });
        box.appendChild(open);

        const anchor = panel.querySelector(".role-management");
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor); else panel.appendChild(box);
    }

    setInterval(addEntry, 2000);
    addEntry();

})();


/* =========================================================
   OQAVIRA WELCOME TOUR
   Three short screens for new members: what you want to do,
   staying safe, and getting ready (secure chat and profile).
   ========================================================= */
(function () {

    const T = window.OqTools;
    if (!T) return;

    const el = T.el;
    const GOALS = [
        ["service", "🔧", "Find a service", "Plumbers, tailors, cleaners and more"],
        ["job",     "💼", "Find a job", "Jobs near you"],
        ["offer",   "🏪", "Offer my services", "Get customers and requests"],
        ["community", "💬", "Meet people", "Posts, groups and stories"]
    ];

    let overlay = null;

    function keyFor(id) { return "oqWelcomeDone_" + id; }

    function finish(id) {
        try { localStorage.setItem(keyFor(id), "1"); } catch (e) { /* fine */ }
        if (overlay) { overlay.remove(); overlay = null; }
        document.body.classList.remove("oq-welcome-open");
    }

    function go(goal) {
        if (goal === "service" || goal === "job") {
            if (T.open) T.open("search");
        } else if (goal === "offer") {
            const b = document.getElementById("openProfileBtn");
            if (b) b.click();
            setTimeout(function () {
                const roles = document.querySelector("#profilePanel .role-management");
                if (roles) roles.scrollIntoView({ behavior: "smooth", block: "start" });
            }, 400);
        } else if (goal === "community") {
            const b = document.getElementById("openCommunityBtn");
            if (b) b.click();
        }
    }

    function show(userId) {

        if (overlay) return;

        overlay = el("div", "oq-welcome", "");
        document.body.classList.add("oq-welcome-open");

        const card = el("div", "oq-welcome-card", "");
        overlay.appendChild(card);
        document.body.appendChild(overlay);

        let goal = "";

        const skip = el("button", "oq-welcome-skip", "Skip");
        skip.type = "button";
        skip.addEventListener("click", function () { finish(userId); });

        function dots(n) {
            const d = el("div", "oq-welcome-dots", "");
            for (let i = 0; i < 3; i++) d.appendChild(el("span", i === n ? "on" : "", ""));
            return d;
        }

        function step1() {
            card.replaceChildren(skip, dots(0),
                el("h2", "", "Welcome to OQAVIRA 👋"),
                el("p", "", "What would you like to do first?"));
            const grid = el("div", "oq-welcome-goals", "");
            GOALS.forEach(function (g) {
                const b = el("button", "oq-welcome-goal", "");
                b.type = "button";
                b.append(el("span", "oq-welcome-icon", g[1]), el("strong", "", g[2]), el("small", "", g[3]));
                b.addEventListener("click", function () { goal = g[0]; step2(); });
                grid.appendChild(b);
            });
            card.appendChild(grid);
        }

        function step2() {
            card.replaceChildren(skip, dots(1),
                el("h2", "", "Stay safe 🛡️"));
            const list = el("ul", "oq-welcome-list", "");
            [
                "Never share your password, OTP or recovery phrase. OQAVIRA staff never ask for them.",
                "Never pay a stranger a registration or recruitment fee.",
                "Agree the price and the job in the app chat before you pay.",
                "Meet new people in public places.",
                "Use Block and Report on any chat or profile if something feels wrong."
            ].forEach(function (t) { list.appendChild(el("li", "", t)); });
            card.appendChild(list);
            const next = el("button", "btn btn-gold oq-at-wide", "Next");
            next.type = "button";
            next.addEventListener("click", step3);
            card.appendChild(next);
        }

        function step3() {

            card.replaceChildren(skip, dots(2),
                el("h2", "", "Get ready ✅"),
                el("p", "", "Two quick things so people can reach you."));

            const chat = el("div", "oq-welcome-check", "⏳ Setting up secure chat…");
            const profile = el("div", "oq-welcome-check", "");
            profile.appendChild(el("span", "", "📝 Add your photo and details"));
            const open = el("button", "oq-btn", "Open profile");
            open.type = "button";
            open.addEventListener("click", function () {
                finish(userId);
                const b = document.getElementById("openProfileBtn");
                if (b) b.click();
            });
            profile.appendChild(open);

            card.append(chat, profile);

            const ensure = typeof window.oqEnsureMyDevice === "function" ? window.oqEnsureMyDevice() : Promise.resolve();
            Promise.race([ensure, new Promise(function (r) { setTimeout(function () { r("slow"); }, 6000); })])
                .then(function (result) {
                    chat.textContent = result === "slow"
                        ? "⏳ Secure chat is still setting up. You can check it later in Dashboard, Messaging check."
                        : "✅ Secure chat is ready";
                })
                .catch(function () { chat.textContent = "⚠️ Secure chat needs a repair. Open Dashboard, Messaging check."; });

            const start = el("button", "btn btn-gold oq-at-wide", "Start using OQAVIRA");
            start.type = "button";
            start.addEventListener("click", function () { finish(userId); go(goal); });
            card.appendChild(start);
        }

        step1();
    }

    window.OqWelcome = {
        show: function () {
            supabaseClient.auth.getSession().then(function (r) {
                const user = r && r.data && r.data.session && r.data.session.user;
                show(user ? user.id : "guest");
            });
        }
    };

    async function check() {

        if (overlay) return;
        const dash = document.getElementById("dashboard");
        if (!dash || dash.classList.contains("hidden")) return;

        let user = null;
        try {
            const r = await supabaseClient.auth.getSession();
            user = r && r.data && r.data.session && r.data.session.user;
        } catch (e) { return; }
        if (!user) return;

        let done = false;
        try { done = !!localStorage.getItem(keyFor(user.id)); } catch (e) { return; }
        if (done) return;

        // only members who joined in the last 14 days see it by themselves
        const age = Date.now() - new Date(user.created_at || 0).getTime();
        if (!(age >= 0 && age < 14 * 86400000)) {
            try { localStorage.setItem(keyFor(user.id), "1"); } catch (e) { /* fine */ }
            return;
        }

        show(user.id);
    }

    setInterval(check, 3000);
    setTimeout(check, 1500);

})();


/* =========================================================
   OQAVIRA DISCOVERY FILTERS
   Price, rating and sort for Services. Job type, workplace,
   salary and sort for Jobs. No SQL needed: uses ratings that
   are already in the database (ratings_for_services).
   ========================================================= */
(function () {

    const state = {
        svc: { min: "", max: "", rating: "", sort: "" },
        job: { type: "", place: "", salary: "", sort: "" }
    };
    const ratings = {};
    let ratingsLoaded = false;

    function num(v) { const n = Number(String(v).replace(/[^0-9.]/g, "")); return isFinite(n) && String(v).trim() !== "" ? n : null; }
    function ago(job) { return new Date(job.created_at || 0).getTime(); }

    function rate(id) { const r = ratings[id]; return r && Number(r.review_count) > 0 ? Number(r.avg_rating) : 0; }

    function count() {
        const v = state.svc;
        return [v.min, v.max, v.rating, v.sort].filter(Boolean).length;
    }

    window.OqFilters = {

        hasSort: function () { return !!state.svc.sort; },

        services: function (list, distanceOf) {
            const f = state.svc;
            const min = num(f.min), max = num(f.max), stars = Number(f.rating) || 0;

            for (let i = list.length - 1; i >= 0; i--) {
                const price = list[i].price === null || list[i].price === undefined ? null : Number(list[i].price);
                if (min !== null && (price === null || price < min)) { list.splice(i, 1); continue; }
                if (max !== null && (price === null || price > max)) { list.splice(i, 1); continue; }
                if (stars && rate(list[i].id) < stars) { list.splice(i, 1); }
            }

            const by = {
                price_low:  function (a, b) { return (a.price == null ? 1e15 : Number(a.price)) - (b.price == null ? 1e15 : Number(b.price)); },
                price_high: function (a, b) { return (b.price == null ? -1 : Number(b.price)) - (a.price == null ? -1 : Number(a.price)); },
                rating:     function (a, b) { return rate(b.id) - rate(a.id); },
                newest:     function (a, b) { return new Date(b.created_at || 0) - new Date(a.created_at || 0); },
                nearest:    function (a, b) { return distanceOf ? distanceOf(a) - distanceOf(b) : 0; }
            }[f.sort];
            if (by) list.sort(by);
        },

        jobs: function (list) {
            const f = state.job;
            const minSalary = num(f.salary);

            for (let i = list.length - 1; i >= 0; i--) {
                const j = list[i];
                if (f.type && j.job_type !== f.type) { list.splice(i, 1); continue; }
                if (f.place && j.workplace_type !== f.place) { list.splice(i, 1); continue; }
                if (minSalary !== null && !(Number(j.salary_max || j.salary_min || 0) >= minSalary)) { list.splice(i, 1); }
            }

            if (f.sort === "salary") list.sort(function (a, b) { return Number(b.salary_max || b.salary_min || 0) - Number(a.salary_max || a.salary_min || 0); });
            if (f.sort === "oldest") list.sort(function (a, b) { return ago(a) - ago(b); });
            if (f.sort === "newest") list.sort(function (a, b) { return ago(b) - ago(a); });
        }
    };

    function field(label, control) {
        const wrap = document.createElement("label");
        wrap.className = "oq-flt-field";
        const span = document.createElement("span");
        span.textContent = label;
        wrap.append(span, control);
        return wrap;
    }

    function select(options, value, onChange) {
        const s = document.createElement("select");
        options.forEach(function (o) {
            const opt = document.createElement("option");
            opt.value = o[0]; opt.textContent = o[1];
            s.appendChild(opt);
        });
        s.value = value;
        s.addEventListener("change", function () { onChange(s.value); });
        return s;
    }

    function input(placeholder, value, onChange) {
        const i = document.createElement("input");
        i.type = "text"; i.inputMode = "numeric"; i.placeholder = placeholder; i.value = value;
        i.addEventListener("input", function () { onChange(i.value); });
        return i;
    }

    function panel(title, build, rerender, clear, countOf) {

        const box = document.createElement("div");
        box.className = "oq-flt";

        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "oq-flt-toggle";

        const body = document.createElement("div");
        body.className = "oq-flt-body hidden";

        function paintToggle() {
            const n = countOf();
            toggle.textContent = "⚙️ " + title + (n ? " (" + n + ")" : "");
            toggle.classList.toggle("on", n > 0);
        }

        const grid = document.createElement("div");
        grid.className = "oq-flt-grid";
        build(grid, function () { paintToggle(); rerender(); });

        const reset = document.createElement("button");
        reset.type = "button";
        reset.className = "btn btn-outline oq-flt-clear";
        reset.textContent = "Clear filters";
        reset.addEventListener("click", function () {
            clear();
            grid.replaceChildren();
            build(grid, function () { paintToggle(); rerender(); });
            paintToggle(); rerender();
        });

        body.append(grid, reset);
        toggle.addEventListener("click", function () { body.classList.toggle("hidden"); });
        box.append(toggle, body);
        paintToggle();
        return box;
    }

    async function loadRatings() {
        if (ratingsLoaded) return;
        ratingsLoaded = true;
        try {
            const ids = (typeof availableServices !== "undefined" ? availableServices : []).map(function (x) { return x.id; });
            for (let i = 0; i < ids.length; i += 200) {
                const r = await supabaseClient.rpc("ratings_for_services", { p_ids: ids.slice(i, i + 200) });
                if (!r.error) (r.data || []).forEach(function (row) { ratings[row.service_id] = row; });
            }
        } catch (e) { /* ratings are optional */ }
    }

    function addServices() {
        const anchor = document.querySelector(".service-search");
        if (!anchor || document.getElementById("oqSvcFilters")) return;

        const box = panel("Price, rating and sort", function (grid, changed) {
            const f = state.svc;
            grid.append(
                field("Lowest price (₦)", input("e.g. 5000", f.min, function (v) { f.min = v; changed(); })),
                field("Highest price (₦)", input("e.g. 20000", f.max, function (v) { f.max = v; changed(); })),
                field("Rating", select([["", "Any"], ["3", "★ 3 and above"], ["4", "★ 4 and above"], ["4.5", "★ 4.5 and above"]], f.rating, function (v) {
                    f.rating = v; if (v) loadRatings().then(function () { changed(); }); else changed();
                })),
                field("Sort by", select([["", "Default"], ["newest", "Newest"], ["price_low", "Price: low to high"], ["price_high", "Price: high to low"], ["rating", "Best rated"], ["nearest", "Nearest (use location)"]], f.sort, function (v) {
                    f.sort = v; if (v === "rating") loadRatings().then(function () { changed(); }); else changed();
                }))
            );
        }, function () { displayServices(); }, function () { state.svc = { min: "", max: "", rating: "", sort: "" }; }, count);

        box.id = "oqSvcFilters";
        anchor.insertAdjacentElement("afterend", box);
    }

    function addJobs() {
        const anchor = document.querySelector(".jobs-search");
        if (!anchor || document.getElementById("oqJobFilters")) return;

        const box = panel("Type, salary and sort", function (grid, changed) {
            const f = state.job;
            grid.append(
                field("Job type", select([["", "Any"], ["full_time", "Full-time"], ["part_time", "Part-time"], ["contract", "Contract"], ["temporary", "Temporary"], ["internship", "Internship"], ["apprenticeship", "Apprenticeship"], ["freelance", "Freelance"], ["casual", "Casual"]], f.type, function (v) { f.type = v; changed(); })),
                field("Workplace", select([["", "Any"], ["onsite", "On-site"], ["hybrid", "Hybrid"], ["remote", "Remote"]], f.place, function (v) { f.place = v; changed(); })),
                field("Pays at least (₦)", input("e.g. 100000", f.salary, function (v) { f.salary = v; changed(); })),
                field("Sort by", select([["", "Default"], ["newest", "Newest"], ["oldest", "Oldest"], ["salary", "Highest salary"]], f.sort, function (v) { f.sort = v; changed(); }))
            );
        }, function () { displayJobs(); }, function () { state.job = { type: "", place: "", salary: "", sort: "" }; },
        function () { return Object.values(state.job).filter(Boolean).length; });

        box.id = "oqJobFilters";
        anchor.insertAdjacentElement("afterend", box);
    }

    function boot() { addServices(); addJobs(); }
    boot();
    setTimeout(boot, 1200);
    setInterval(boot, 4000);

})();


/* =========================================================
   OQAVIRA SPEED ON MOBILE DATA
   1. Photos are shrunk on the phone before upload.
   2. Images load only when you scroll to them.
   3. The service worker keeps pictures for repeat visits.
   ========================================================= */
(function () {

    const MAX_SIDE = 1600;
    const SKIP_BELOW = 350 * 1024;

    function shrink(file) {

        return new Promise(function (resolve) {

            try {
                if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < SKIP_BELOW) { resolve(file); return; }

                const url = URL.createObjectURL(file);
                const img = new Image();

                img.onload = function () {
                    try {
                        URL.revokeObjectURL(url);
                        const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
                        const w = Math.max(1, Math.round(img.naturalWidth * scale));
                        const h = Math.max(1, Math.round(img.naturalHeight * scale));
                        const canvas = document.createElement("canvas");
                        canvas.width = w; canvas.height = h;
                        canvas.getContext("2d").drawImage(img, 0, 0, w, h);

                        const type = file.type === "image/png" ? "image/png" : file.type;
                        canvas.toBlob(function (blob) {
                            if (!blob || blob.size >= file.size) { resolve(file); return; }
                            try { resolve(new File([blob], file.name, { type: blob.type, lastModified: Date.now() })); }
                            catch (e) { resolve(blob); }
                        }, type, 0.82);
                    } catch (e) { resolve(file); }
                };
                img.onerror = function () { URL.revokeObjectURL(url); resolve(file); };
                img.src = url;

            } catch (e) { resolve(file); }
        });
    }

    window.OqShrinkImage = shrink;

    /* wrap storage uploads once the client exists */
    try {
        const storage = supabaseClient.storage;
        const originalFrom = storage.from.bind(storage);

        storage.from = function (bucket) {
            const api = originalFrom(bucket);
            if (!api || typeof api.upload !== "function" || api.__oqShrink) return api;
            const upload = api.upload.bind(api);
            api.upload = async function (path, body, options) {
                const small = await shrink(body);
                const opts = small !== body && options && options.contentType
                    ? Object.assign({}, options, { contentType: small.type || options.contentType })
                    : options;
                return upload(path, small, opts);
            };
            api.__oqShrink = true;
            return api;
        };
    } catch (e) { /* uploads still work without shrinking */ }

    /* lazy images */
    function lazy(img) {
        if (!img || img.__oqLazy) return;
        img.__oqLazy = true;
        if (img.closest("header, .site-header, .oq-welcome, .oq-brand")) return;
        if (!img.hasAttribute("loading")) img.loading = "lazy";
        if (!img.hasAttribute("decoding")) img.decoding = "async";
    }

    document.querySelectorAll("img").forEach(lazy);

    new MutationObserver(function (list) {
        list.forEach(function (m) {
            m.addedNodes.forEach(function (n) {
                if (n.nodeType !== 1) return;
                if (n.tagName === "IMG") lazy(n);
                else if (n.querySelectorAll) n.querySelectorAll("img").forEach(lazy);
            });
        });
    }).observe(document.documentElement, { childList: true, subtree: true });

})();


/* =========================================================
   OQAVIRA LIVE CHAT STATUS
   Shows "typing…" and "online" in the chat header.
   Uses Supabase Realtime only (no SQL, nothing is stored).
   ========================================================= */
(function () {

    let channel = null;
    let convId = null;
    let me = null;
    let typingTimer = null;
    let lastSent = 0;
    let otherOnline = false;
    let otherTyping = false;

    function label() { return document.querySelector("#privateChatWindow .oq-chat-profile small"); }

    function paint() {
        const small = label();
        if (!small) return;
        small.textContent = otherTyping ? "typing…" : (otherOnline ? "● online" : "Private conversation");
        small.classList.toggle("oq-live-on", otherOnline || otherTyping);
    }

    async function detach() {
        if (!channel) return;
        const old = channel;
        channel = null; convId = null; otherOnline = false; otherTyping = false;
        clearTimeout(typingTimer);
        try { await supabaseClient.removeChannel(old); } catch (e) { /* fine */ }
    }

    async function attach(conversationId) {

        if (convId === conversationId && channel) return;
        await detach();

        try {
            const r = await supabaseClient.auth.getUser();
            me = r && r.data && r.data.user && r.data.user.id;
            if (!me) return;

            convId = conversationId;
            const ch = supabaseClient.channel("oq-live-" + conversationId, { config: { presence: { key: me }, broadcast: { self: false } } });
            channel = ch;

            ch.on("broadcast", { event: "typing" }, function (msg) {
                if (!msg || !msg.payload || msg.payload.user === me) return;
                otherTyping = true; paint();
                clearTimeout(typingTimer);
                typingTimer = setTimeout(function () { otherTyping = false; paint(); }, 3500);
            });

            ch.on("presence", { event: "sync" }, function () {
                const state = ch.presenceState ? ch.presenceState() : {};
                otherOnline = Object.keys(state).some(function (k) { return k !== me; });
                paint();
            });

            ch.subscribe(function (status) {
                if (status === "SUBSCRIBED") ch.track({ at: Date.now() });
            });

            setTimeout(paint, 300);
        } catch (e) { /* live status is optional */ }
    }

    /* tell the other person we are typing (at most every 2.5 seconds) */
    document.addEventListener("input", function (event) {
        if (!channel || !event.target || event.target.id !== "privateMessageInput") return;
        const now = Date.now();
        if (now - lastSent < 2500) return;
        lastSent = now;
        try { channel.send({ type: "broadcast", event: "typing", payload: { user: me } }); } catch (e) { /* fine */ }
    });

    /* join when a chat opens */
    const original = window.oqaviraStartMessageHistory;
    if (typeof original === "function") {
        window.oqaviraStartMessageHistory = function (conversationId) {
            attach(conversationId);
            return original.apply(this, arguments);
        };
        try { oqaviraStartMessageHistory = window.oqaviraStartMessageHistory; } catch (e) { /* global binding */ }
    }

    /* leave when the chat is closed */
    setInterval(function () {
        if (channel && !document.querySelector("#privateChatWindow .oq-demo-chat-header")) detach();
        else if (channel && !document.body.classList.contains("oq-chat-screen-open") && !document.querySelector(".chat-open")) detach();
    }, 4000);

    window.addEventListener("pagehide", detach);

    window.OqLive = { attach: attach, detach: detach };

})();


/* =========================================================
   OQAVIRA WHATSAPP-STYLE CHAT
   - Full emoji picker (categories, search, recents)
   - Big emoji-only messages
   - Day separators (Today, Yesterday)
   - Emoji reactions on messages (press and hold, or double tap)
   Needs oqavira-chat-reactions.sql for reactions only.
   ========================================================= */
(function () {

    /* ---------- emoji data ---------- */
    const CATS = [
        ["😀", "Smileys", "😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😗 ☺️ 😚 😙 🥲 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🤫 🤔 🤐 🤨 😐 😑 😶 😏 😒 🙄 😬 😮‍💨 🤥 😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🤧 🥵 🥶 🥴 😵 🤯 🤠 🥳 🥸 😎 🤓 🧐 😕 😟 🙁 ☹️ 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬 😈 👿 💀 ☠️ 💩 🤡 👹 👺 👻 👽 🤖 😺 😸 😹 😻 😼 😽 🙀 😿 😾"],
        ["👍", "Hands", "👍 👎 👌 🤌 🤏 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ ✋ 🤚 🖐️ 🖖 👋 🤝 👏 🙌 👐 🤲 🙏 ✍️ 💪 🦾 🫶 🫰 🫱 🫲 🫳 🫴 💅 🤳 👀 👁️ 👅 👄 🧠 🫀 🦷 👂 👃"],
        ["❤️", "Hearts", "❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💟 ♥️ 💌 💋 💍 💎 🌹 🥀 🌷 🌸 💐 ✨ ⭐ 🌟 💫 🔥 💥 💯 💢 💦 💨 🎉 🎊 🎈 🎁 🏆 🥇 🥈 🥉"],
        ["🧑", "People", "👶 🧒 👦 👧 🧑 👨 👩 🧓 👴 👵 🙍 🙎 🙅 🙆 💁 🙋 🧏 🙇 🤦 🤷 👮 💂 🕵️ 👷 🤴 👸 👳 👲 🧕 🤵 👰 🤰 🤱 👼 🎅 🤶 🦸 🦹 🧙 🧚 🧛 🧜 🧝 🧞 🧟 💆 💇 🚶 🏃 💃 🕺 🧍 🧎 👯 🧖 🧗 🏄 🏊 🚴 🤸 ⛹️ 🏋️ 👨‍👩‍👧 👪"],
        ["🐶", "Animals", "🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐒 🐔 🐧 🐦 🐤 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🐛 🦋 🐌 🐞 🐜 🦟 🐢 🐍 🦎 🐙 🦑 🦐 🦀 🐠 🐟 🐬 🐳 🐋 🦈 🐊 🐅 🐆 🦓 🦍 🐘 🦛 🦏 🐪 🐫 🦒 🐃 🐂 🐄 🐎 🐖 🐏 🐑 🐐 🦌 🐕 🐩 🐈 🐓 🦃 🕊️ 🐇 🐁 🐀 🐿️ 🌵 🌴 🌳 🌲 🌱 🌿 🍀 🍁 🍂 🌾 🌻 🌼 🌞 🌝 🌙 ⭐ ☁️ ⛅ 🌧️ ⛈️ 🌈 ❄️ ☃️ 🌊"],
        ["🍔", "Food", "🍎 🍏 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🍆 🥑 🥦 🥬 🥒 🌶️ 🌽 🥕 🧄 🧅 🥔 🍠 🥐 🍞 🥖 🧀 🥚 🍳 🥞 🧇 🥓 🥩 🍗 🍖 🌭 🍔 🍟 🍕 🥪 🌮 🌯 🥗 🍝 🍜 🍲 🍛 🍣 🍱 🥟 🍤 🍙 🍚 🍘 🍥 🍢 🍡 🍧 🍨 🍦 🥧 🧁 🍰 🎂 🍮 🍭 🍬 🍫 🍿 🍩 🍪 🌰 🥜 🍯 🥛 🍼 ☕ 🍵 🧃 🥤 🍶 🍺 🍻 🥂 🍷 🥃 🍸 🍹 🍾 🧊 🥄 🍴 🍽️"],
        ["⚽", "Activities", "⚽ 🏀 🏈 ⚾ 🎾 🏐 🏉 🎱 🏓 🏸 🥊 🥋 ⛳ 🎣 🎽 🛹 ⛸️ 🎿 🏂 🏆 🥇 🎖️ 🏅 🎯 🎮 🕹️ 🎲 🧩 ♟️ 🎭 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🎷 🎺 🎸 🎻 📚 🎓 🎪 🎟️"],
        ["🚗", "Travel", "🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🚚 🚛 🚜 🛵 🏍️ 🚲 🛺 🚂 🚆 🚇 ✈️ 🛫 🛬 🚀 🚁 ⛵ 🚤 🛳️ ⚓ ⛽ 🚦 🚧 🗺️ 🗽 🗼 🏰 🏯 🏟️ 🎡 🎢 ⛲ ⛺ 🏠 🏡 🏢 🏥 🏦 🏨 🏪 🏫 🏭 ⛪ 🕌 🛕 🕍 🌅 🌄 🌆 🌃 🌉"],
        ["📱", "Objects", "⌚ 📱 💻 ⌨️ 🖥️ 🖨️ 🖱️ 💾 📷 📹 🎥 📞 ☎️ 📺 📻 🔋 🔌 💡 🔦 🕯️ 💰 💵 💴 💳 🧾 ✉️ 📧 📦 📮 ✏️ 🖊️ 📝 📁 📂 📅 📆 📈 📉 📊 📌 📎 ✂️ 🔒 🔓 🔑 🔨 ⛏️ 🛠️ 🔧 🔩 ⚙️ 🧰 🧲 💊 💉 🩺 🩹 🧹 🧺 🧼 🧽 🪣 🚪 🛏️ 🚿 🛁 🚽 🛒 🎒 👜 👛 👓 🕶️ 👔 👕 👖 👗 👘 👟 👠 👑 🎩"],
        ["✅", "Symbols", "✅ ❌ ❎ ✔️ ➕ ➖ ➗ ✖️ ❓ ❔ ❕ ❗ ‼️ ⁉️ ⚠️ 🚫 ⛔ 📵 🔞 ♻️ 💲 ©️ ®️ ™️ #️⃣ 0️⃣ 1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣ 8️⃣ 9️⃣ 🔟 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ 🟤 ⬆️ ⬇️ ⬅️ ➡️ ↩️ ↪️ 🔄 🔔 🔕 🔊 🔇 ⏰ ⌛ ⏳ 🆗 🆕 🆒 🆓 🔝 🔜"],
        ["🇳🇬", "Flags", "🇳🇬 🇬🇭 🇿🇦 🇰🇪 🇪🇬 🇲🇦 🇸🇳 🇨🇲 🇨🇮 🇪🇹 🇹🇿 🇺🇬 🇷🇼 🇬🇧 🇺🇸 🇨🇦 🇫🇷 🇩🇪 🇮🇹 🇪🇸 🇵🇹 🇳🇱 🇧🇷 🇦🇷 🇲🇽 🇮🇳 🇨🇳 🇯🇵 🇰🇷 🇦🇪 🇸🇦 🇹🇷 🇦🇺 🏳️ 🏴 🏁 🚩"]
    ];

    const KEYWORDS = {
        laugh: "😂 🤣 😆 😄 😹", funny: "😂 🤣 😜 🤡", smile: "😀 😃 😄 😊 🙂", happy: "😊 😄 🥳 😁 🎉", love: "❤️ 😍 🥰 😘 💕 💖", heart: "❤️ 🧡 💛 💚 💙 💜 🖤 💔",
        sad: "😢 😭 😞 😔 🥺", cry: "😭 😢 🥲 😿", angry: "😡 😠 🤬 👿", cool: "😎 😏 🆒", kiss: "😘 😗 💋", wink: "😉 😜",
        thanks: "🙏 🤝 ❤️", pray: "🙏", ok: "👌 👍 ✅ 🆗", yes: "✅ 👍 ✔️", no: "❌ 👎 🚫", good: "👍 👌 💯 ✅", fire: "🔥 💥", money: "💰 💵 💳 🤑",
        party: "🎉 🥳 🎊 🎈", birthday: "🎂 🎈 🎁 🥳", food: "🍔 🍕 🍗 🍛 🍲", eat: "🍔 🍕 🍗 🍛 😋", drink: "🍺 🥤 ☕ 🍷", work: "💼 🛠️ 🔧 👷", phone: "📱 📞 ☎️",
        car: "🚗 🚕 🚌", home: "🏠 🏡", time: "⏰ ⌛ ⏳", sleep: "😴 🛏️", think: "🤔 🧐", shock: "😱 😮 🤯 😲", sorry: "🙏 😔 🥺", hello: "👋 🙋", bye: "👋",
        nigeria: "🇳🇬", congrats: "🎉 👏 🥳 🏆", clap: "👏 🙌", strong: "💪", sick: "🤒 🤢 🤧 😷", tired: "😩 😫 🥱 😴", scared: "😨 😰 😱", baby: "👶 🍼", dog: "🐶 🐕", cat: "🐱 🐈"
    };

    const CAT_TOKENS = CATS.map(function (c) { return c[2].split(/\s+/).filter(Boolean); });
    const RECENT_KEY = "oqEmojiRecent";
    const QUICK = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

    function recents() {
        try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]").slice(0, 32); } catch (e) { return []; }
    }
    function pushRecent(e) {
        try {
            const list = [e].concat(recents().filter(function (x) { return x !== e; })).slice(0, 32);
            localStorage.setItem(RECENT_KEY, JSON.stringify(list));
        } catch (err) { /* fine */ }
    }

    function mk(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined) n.textContent = text;
        return n;
    }

    function toast(text) {
        if (window.OqTools && window.OqTools.toast) window.OqTools.toast(text);
    }

    /* ---------- emoji picker (shared: composer + reactions "+") ---------- */
    function buildPicker(onPick, opts) {

        opts = opts || {};
        const panel = mk("div", "oq-ep");

        const search = mk("input", "oq-ep-search");
        search.type = "search";
        search.placeholder = "Search emoji (e.g. love, laugh, money)";
        search.setAttribute("aria-label", "Search emoji");

        const tabs = mk("div", "oq-ep-tabs");
        const grid = mk("div", "oq-ep-grid");
        let active = recents().length ? -1 : 0;

        function fill(list) {
            grid.replaceChildren();
            if (!list.length) { grid.appendChild(mk("p", "oq-ep-none", "No emoji found")); return; }
            list.forEach(function (e) {
                const b = mk("button", "oq-ep-emoji", e);
                b.type = "button";
                b.addEventListener("click", function () { pushRecent(e); onPick(e); });
                grid.appendChild(b);
            });
        }

        function show() {
            tabs.querySelectorAll("button").forEach(function (b) { b.classList.toggle("on", Number(b.dataset.i) === active); });
            fill(active === -1 ? recents() : CAT_TOKENS[active]);
            grid.scrollTop = 0;
        }

        const rec = mk("button", "oq-ep-tab", "🕘");
        rec.type = "button"; rec.dataset.i = "-1"; rec.setAttribute("aria-label", "Recent");
        rec.addEventListener("click", function () { search.value = ""; active = -1; show(); });
        tabs.appendChild(rec);

        CATS.forEach(function (c, i) {
            const b = mk("button", "oq-ep-tab", c[0]);
            b.type = "button"; b.dataset.i = String(i); b.setAttribute("aria-label", c[1]);
            b.addEventListener("click", function () { search.value = ""; active = i; show(); });
            tabs.appendChild(b);
        });

        search.addEventListener("input", function () {
            const q = search.value.trim().toLowerCase();
            if (!q) { show(); return; }
            const found = [];
            function add(list) { list.forEach(function (e) { if (found.indexOf(e) < 0) found.push(e); }); }
            Object.keys(KEYWORDS).forEach(function (k) { if (k.indexOf(q) === 0 || q.indexOf(k) === 0) add(KEYWORDS[k].split(" ")); });
            CATS.forEach(function (c, i) { if (c[1].toLowerCase().indexOf(q) === 0) add(CAT_TOKENS[i]); });
            fill(found);
        });

        const head = mk("div", "oq-ep-head");
        head.appendChild(search);
        if (opts.extra) head.appendChild(opts.extra);

        panel.append(head, tabs, grid);
        show();
        return panel;
    }

    /* ---------- composer: emoji panel takes the keyboard's place ---------- */
    function enhanceComposer(form) {

        if (form.dataset.oqWa) return;
        form.dataset.oqWa = "1";

        const input = form.querySelector("#privateMessageInput");
        const emojiBtn = form.querySelector(".oq-composer-main .oq-composer-icon-btn");
        const send = form.querySelector('button[type="submit"]');
        const chat = document.getElementById("privateChatWindow");
        if (!input || !emojiBtn || !chat) return;

        form.classList.add("oq-wa-form");

        if (send) {
            send.textContent = "➤";
            send.setAttribute("aria-label", "Send");
            send.classList.add("oq-wa-send");
        }

        let dock = null;

        function close(showKeyboard) {
            if (dock) { dock.remove(); dock = null; }
            emojiBtn.textContent = "😊";
            input.inputMode = "text";
            if (showKeyboard) input.focus();
        }

        function insert(emoji) {
            // keep the caret where it was; the keyboard stays hidden
            const start = input.selectionStart == null ? input.value.length : input.selectionStart;
            const end = input.selectionEnd == null ? start : input.selectionEnd;
            input.setRangeText(emoji, start, end, "end");
            input.dispatchEvent(new Event("input", { bubbles: true }));
            try { input.focus({ preventScroll: true }); } catch (e) { /* fine */ }
        }

        function backspace() {
            const start = input.selectionStart == null ? input.value.length : input.selectionStart;
            const end = input.selectionEnd == null ? start : input.selectionEnd;
            if (start !== end) {
                input.setRangeText("", start, end, "end");
            } else if (start > 0) {
                const before = Array.from(input.value.slice(0, start));
                const removed = before.pop();
                input.setRangeText("", start - removed.length, start, "end");
            }
            input.dispatchEvent(new Event("input", { bubbles: true }));
        }

        function open() {
            const del = mk("button", "oq-ep-del", "⌫");
            del.type = "button";
            del.setAttribute("aria-label", "Delete");
            // do not steal focus from the message box
            del.addEventListener("mousedown", function (e) { e.preventDefault(); });
            del.addEventListener("click", backspace);

            const picker = buildPicker(insert, { extra: del });
            picker.querySelectorAll(".oq-ep-emoji, .oq-ep-tab").forEach(function () {});
            picker.addEventListener("mousedown", function (e) { if (e.target.tagName !== "INPUT") e.preventDefault(); });

            dock = mk("div", "oq-ep-dock");
            dock.appendChild(picker);
            form.insertAdjacentElement("afterend", dock);

            emojiBtn.textContent = "⌨️";
            // caret stays visible in the box, but no keyboard pops up
            input.inputMode = "none";
            input.focus();
            const end = input.value.length;
            try { input.setSelectionRange(end, end); } catch (e) { /* fine */ }
        }

        emojiBtn.addEventListener("click", function (event) {
            event.stopImmediatePropagation();
            event.preventDefault();
            if (dock) close(true); else open();
        }, true);

        // tapping the box while the panel is open brings the keyboard back
        input.addEventListener("click", function () { if (dock) close(true); });
        form.addEventListener("submit", function () { close(false); });
        window.__oqCloseEmoji = function () { if (dock) close(false); };
    }

    /* ---------- message polish: emoji-only bubbles, day separators ---------- */
    const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}|\p{Regional_Indicator}|[\u200d\ufe0f\u20e3]|\s)+$/u;

    function emojiCount(text) {
        const segs = typeof Intl !== "undefined" && Intl.Segmenter
            ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)).map(function (s) { return s.segment; })
            : Array.from(text);
        return segs.filter(function (s) { return s.trim(); }).length;
    }

    function dayLabel(date) {
        const d = new Date(date), now = new Date();
        const a = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
        const b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
        const diff = Math.round((b - a) / 86400000);
        if (diff === 0) return "Today";
        if (diff === 1) return "Yesterday";
        return d.toLocaleDateString(undefined, { weekday: diff < 7 ? "long" : undefined, day: "numeric", month: "long", year: d.getFullYear() === now.getFullYear() ? undefined : "numeric" });
    }

    function polish(list) {

        let last = "";
        list.querySelectorAll(":scope > .oq-day, :scope > .oq-message-item").forEach(function (node) {

            if (node.classList.contains("oq-day")) {
                const next = node.nextElementSibling;
                if (!next || !next.classList.contains("oq-message-item") || next.dataset.day !== node.dataset.day) node.remove();
                return;
            }

            const bubble = node.querySelector(".oq-message-bubble");
            if (bubble && !node.dataset.oqEmo) {
                node.dataset.oqEmo = "1";
                const clone = bubble.cloneNode(true);
                clone.querySelectorAll(".oq-meta, .oq-quote").forEach(function (n) { n.remove(); });
                const text = (clone.textContent || "").trim();
                if (text && text.length <= 24 && !bubble.querySelector("button, img, audio, .oq-quote") && EMOJI_ONLY.test(text) && emojiCount(text) <= 3) {
                    bubble.classList.add("oq-emoji-only");
                }
            }

            if (!node.dataset.day && node.dataset.createdAt) {
                const d = new Date(node.dataset.createdAt);
                node.dataset.day = isNaN(d) ? "" : d.toDateString();
            }

            if (node.dataset.day && node.dataset.day !== last) {
                last = node.dataset.day;
                const prev = node.previousElementSibling;
                if (!(prev && prev.classList.contains("oq-day") && prev.dataset.day === last)) {
                    const chip = mk("div", "oq-day");
                    chip.dataset.day = last;
                    chip.appendChild(mk("span", "", dayLabel(node.dataset.createdAt)));
                    list.insertBefore(chip, node);
                }
            }
        });
    }

    /* ---------- reactions ---------- */
    let rx = { convId: null, me: null, byMessage: {}, channel: null, off: false };

    async function me() {
        if (rx.me) return rx.me;
        try {
            const r = await supabaseClient.auth.getUser();
            rx.me = r && r.data && r.data.user && r.data.user.id;
        } catch (e) { /* fine */ }
        return rx.me;
    }

    function paintReactions(messageId) {

        const item = document.querySelector('#privateMessageList [data-message-id="' + messageId + '"]');
        if (!item) return;

        let bar = item.querySelector(".oq-rx");
        const rows = rx.byMessage[messageId] || {};
        const emojis = {};
        Object.keys(rows).forEach(function (uid) { emojis[rows[uid]] = (emojis[rows[uid]] || 0) + 1; });
        const keys = Object.keys(emojis);

        if (!keys.length) { if (bar) bar.remove(); return; }

        if (!bar) {
            bar = mk("div", "oq-rx");
            const bubble = item.querySelector(".oq-message-bubble");
            if (bubble) bubble.insertAdjacentElement("afterend", bar); else item.appendChild(bar);
        }

        bar.replaceChildren();
        keys.forEach(function (e) {
            const chip = mk("button", "oq-rx-chip" + (rows[rx.me] === e ? " mine" : ""), e + (emojis[e] > 1 ? " " + emojis[e] : ""));
            chip.type = "button";
            chip.addEventListener("click", function () { react(messageId, e); });
            bar.appendChild(chip);
        });
    }

    async function react(messageId, emoji) {

        const uid = await me();
        if (!uid || !rx.convId) return;

        const rows = rx.byMessage[messageId] = rx.byMessage[messageId] || {};
        const same = rows[uid] === emoji;

        // show it straight away, undo if the database refuses
        const before = rows[uid];
        if (same) delete rows[uid]; else rows[uid] = emoji;
        paintReactions(messageId);

        let error = null;
        if (same) {
            error = (await supabaseClient.from("message_reactions").delete().eq("message_id", messageId).eq("user_id", uid)).error;
        } else {
            error = (await supabaseClient.from("message_reactions").upsert(
                { message_id: messageId, conversation_id: rx.convId, user_id: uid, emoji: emoji },
                { onConflict: "message_id,user_id" })).error;
        }

        if (error) {
            if (before === undefined) delete rows[uid]; else rows[uid] = before;
            paintReactions(messageId);
            toast(/does not exist|Could not find|42P01|PGRST205/i.test(String(error.message) + String(error.code))
                ? "Reactions need oqavira-chat-reactions.sql to be run in Supabase."
                : "Could not save your reaction.");
        }
    }

    async function loadReactions(conversationId) {

        if (rx.channel) { try { await supabaseClient.removeChannel(rx.channel); } catch (e) { /* fine */ } rx.channel = null; }
        rx.convId = conversationId; rx.byMessage = {};
        await me();

        try {
            const r = await supabaseClient.from("message_reactions").select("message_id,user_id,emoji").eq("conversation_id", conversationId);
            if (!r.error) {
                (r.data || []).forEach(function (row) {
                    (rx.byMessage[row.message_id] = rx.byMessage[row.message_id] || {})[row.user_id] = row.emoji;
                });
                Object.keys(rx.byMessage).forEach(paintReactions);
            }

            rx.channel = supabaseClient.channel("oq-rx-" + conversationId)
                .on("postgres_changes", { event: "*", schema: "public", table: "message_reactions", filter: "conversation_id=eq." + conversationId }, function (p) {
                    const row = p.eventType === "DELETE" ? p.old : p.new;
                    if (!row || !row.message_id) return;
                    const rows = rx.byMessage[row.message_id] = rx.byMessage[row.message_id] || {};
                    if (p.eventType === "DELETE") delete rows[row.user_id]; else rows[row.user_id] = row.emoji;
                    paintReactions(row.message_id);
                })
                .subscribe();
        } catch (e) { /* reactions are optional */ }
    }

    /* the reaction menu */
    let menu = null;
    function closeMenu() { if (menu) { menu.remove(); menu = null; } }

    function openMenu(item) {

        closeMenu();
        window.__oqMenuItem = item;
        const id = item.dataset.messageId;
        if (!id) return;

        menu = mk("div", "oq-rx-menu");
        const bar = mk("div", "oq-rx-quick");

        QUICK.forEach(function (e) {
            const b = mk("button", "", e);
            b.type = "button";
            b.addEventListener("click", function () { closeMenu(); react(id, e); });
            bar.appendChild(b);
        });

        const more = mk("button", "oq-rx-more", "＋");
        more.type = "button";
        more.setAttribute("aria-label", "More emoji");
        more.addEventListener("click", function () {
            menu.replaceChildren(buildPicker(function (e) { closeMenu(); react(id, e); }));
            menu.classList.add("big");
        });
        bar.appendChild(more);
        menu.appendChild(bar);

        const bubble = item.querySelector(".oq-message-bubble");
        const text = bubble && !bubble.querySelector("img, button") ? (bubble.textContent || "") : "";
        if (text) {
            const copy = mk("button", "oq-rx-act", "📋 Copy");
            copy.type = "button";
            copy.addEventListener("click", function () {
                closeMenu();
                try { navigator.clipboard.writeText(text).then(function () { toast("Copied"); }); } catch (e) { toast("Could not copy"); }
            });
            menu.appendChild(copy);
        }

        const holder = document.createElement("div");
        holder.className = "oq-rx-layer";
        holder.appendChild(menu);
        holder.addEventListener("click", function (ev) { if (ev.target === holder) { holder.remove(); menu = null; } });
        document.body.appendChild(holder);
        menu.__holder = holder;
    }

    const oldClose = closeMenu;
    closeMenu = function () { if (menu && menu.__holder) menu.__holder.remove(); oldClose(); };

    /* long press or double tap on a message */
    (function gestures() {
        let timer = null, startX = 0, startY = 0, lastTap = 0;

        function itemOf(target) { return target && target.closest ? target.closest("#privateMessageList .oq-message-item") : null; }

        document.addEventListener("touchstart", function (e) {
            const item = itemOf(e.target);
            if (!item || e.target.closest("button, a, .oq-rx")) return;
            const t = e.touches[0]; startX = t.clientX; startY = t.clientY;
            timer = setTimeout(function () { timer = null; openMenu(item); }, 500);
        }, { passive: true });

        document.addEventListener("touchmove", function (e) {
            if (!timer) return;
            const t = e.touches[0];
            if (Math.abs(t.clientX - startX) > 10 || Math.abs(t.clientY - startY) > 10) { clearTimeout(timer); timer = null; }
        }, { passive: true });

        ["touchend", "touchcancel"].forEach(function (n) {
            document.addEventListener(n, function () { if (timer) { clearTimeout(timer); timer = null; } }, { passive: true });
        });

        document.addEventListener("dblclick", function (e) {
            const item = itemOf(e.target);
            if (item && !e.target.closest("button, a")) openMenu(item);
        });

        document.addEventListener("contextmenu", function (e) {
            const item = itemOf(e.target);
            if (item) { e.preventDefault(); openMenu(item); }
        });
    })();

    /* ---------- wiring ---------- */
    function sweep() {
        const form = document.querySelector("#privateChatWindow .oq-demo-send-form");
        if (form) enhanceComposer(form);
        const list = document.getElementById("privateMessageList");
        if (list) {
            if (!list.__oqObs) {
                list.__oqObs = true;
                new MutationObserver(function () { polish(list); Object.keys(rx.byMessage).forEach(paintReactions); }).observe(list, { childList: true });
            }
            polish(list);
        }
    }

    new MutationObserver(function () { sweep(); }).observe(document.documentElement, { childList: true, subtree: true });
    sweep();

    const start = window.oqaviraStartMessageHistory;
    if (typeof start === "function") {
        const wrapped = function (conversationId) {
            loadReactions(conversationId);
            return start.apply(this, arguments);
        };
        window.oqaviraStartMessageHistory = wrapped;
        try { oqaviraStartMessageHistory = wrapped; } catch (e) { /* fine */ }
    }

    window.OqEmojiPicker = { build: buildPicker };

})();


/* =========================================================
   OQAVIRA CHAT PLUS (WhatsApp-style extras)
   Reply, voice notes, attach sheet with photo preview,
   delete for everyone, photo viewer, auto-load photos,
   clickable links, time and ticks inside the bubble,
   scroll-to-bottom button, encryption notice.
   Needs oqavira-chat-plus.sql for delete and voice notes.
   ========================================================= */
(function () {

    function mk(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined) n.textContent = text;
        return n;
    }
    function toast(t) { if (window.OqTools && window.OqTools.toast) window.OqTools.toast(t); }
    function chat() { return document.getElementById("privateChatWindow"); }
    function form() { return document.querySelector("#privateChatWindow .oq-demo-send-form"); }
    function list() { return document.getElementById("privateMessageList"); }
    function inputEl() { return document.getElementById("privateMessageInput"); }
    function fileInputs() { const f = form(); return f ? Array.from(f.querySelectorAll('input[type="file"]')) : []; }

    /* ---------- reply ---------- */
    let reply = null;

    function paintReply() {
        const f = form();
        if (!f) return;
        let bar = document.querySelector("#privateChatWindow .oq-replybar");
        if (!reply) { if (bar) bar.remove(); return; }
        if (!bar) {
            bar = mk("div", "oq-replybar");
            f.parentNode.insertBefore(bar, f);
        }
        bar.replaceChildren();
        const body = mk("div", "oq-replybar-body");
        body.append(mk("strong", "", reply.name), mk("span", "", reply.text));
        const x = mk("button", "oq-replybar-x", "✕");
        x.type = "button";
        x.setAttribute("aria-label", "Cancel reply");
        x.addEventListener("click", function () { reply = null; paintReply(); });
        bar.append(body, x);
    }

    window.oqPeekReply = function () { return reply; };
    window.oqClearReply = function () { reply = null; paintReply(); };

    function bubbleText(item) {
        const bubble = item.querySelector(".oq-message-bubble");
        if (!bubble) return "";
        if (bubble.querySelector("audio")) return "🎤 Voice message";
        if (bubble.querySelector("img")) return "📷 Photo";
        const file = bubble.querySelector("button[data-oq-type]");
        if (file) {
            const t = file.dataset.oqType || "";
            if (t.startsWith("audio/")) return "🎤 Voice message";
            if (t.startsWith("image/")) return "📷 Photo";
            return "📎 Document";
        }
        const copy = bubble.cloneNode(true);
        copy.querySelectorAll(".oq-quote, .oq-meta").forEach(function (n) { n.remove(); });
        return (copy.textContent || "").trim();
    }

    function startReply(item) {
        const mine = item.classList.contains("is-outgoing");
        const header = document.querySelector("#privateChatWindow .oq-chat-profile strong");
        reply = {
            id: item.dataset.messageId,
            name: mine ? "You" : (header ? header.textContent : "Message"),
            text: bubbleText(item).slice(0, 140)
        };
        paintReply();
        const i = inputEl();
        if (i) i.focus();
    }
    window.oqStartReply = startReply;

    /* swipe a message to the right to reply */
    (function swipe() {
        let item = null, x0 = 0, y0 = 0, moved = false;
        document.addEventListener("touchstart", function (e) {
            item = e.target.closest ? e.target.closest("#privateMessageList .oq-message-item") : null;
            if (!item || e.target.closest("audio, button, a, .oq-rx")) { item = null; return; }
            x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; moved = false;
        }, { passive: true });
        document.addEventListener("touchmove", function (e) {
            if (!item) return;
            const dx = e.touches[0].clientX - x0, dy = Math.abs(e.touches[0].clientY - y0);
            if (dy > 24) { item.style.transform = ""; item = null; return; }
            if (dx > 8) { moved = true; item.style.transform = "translateX(" + Math.min(dx, 70) + "px)"; }
        }, { passive: true });
        document.addEventListener("touchend", function (e) {
            if (!item) return;
            const dx = (e.changedTouches[0] || {}).clientX - x0;
            item.style.transform = "";
            if (moved && dx > 60) startReply(item);
            item = null;
        }, { passive: true });
    })();

    /* ---------- extra items in the message menu (reply, delete) ---------- */
    const menuObs = new MutationObserver(function () {
        const menu = document.querySelector(".oq-rx-menu:not(.big):not([data-oq-plus])");
        if (!menu || !menu.parentNode) return;
        menu.dataset.oqPlus = "1";
        const id = menu.__itemId || (window.__oqMenuItem && window.__oqMenuItem.dataset.messageId);
        const item = window.__oqMenuItem;
        if (!item) return;

        const rep = mk("button", "oq-rx-act", "↩️ Reply");
        rep.type = "button";
        rep.addEventListener("click", function () { menu.parentNode.remove(); startReply(item); });
        menu.appendChild(rep);

        if (item.classList.contains("is-outgoing")) {
            const del = mk("button", "oq-rx-act danger", "🗑️ Delete for everyone");
            del.type = "button";
            del.addEventListener("click", async function () {
                if (!window.confirm("Delete this message for everyone?")) return;
                menu.parentNode.remove();
                const r = await supabaseClient.rpc("delete_message", { p_id: id });
                if (r.error) {
                    toast(/PGRST202|42883|Could not find|does not exist/i.test(String(r.error.code) + String(r.error.message))
                        ? "Delete needs oqavira-chat-plus.sql to be run in Supabase."
                        : "Could not delete this message.");
                    return;
                }
                markDeleted(id);
            });
            menu.appendChild(del);
        }
    });
    menuObs.observe(document.body, { childList: true });

    function markDeleted(id) {
        const item = document.querySelector('#privateMessageList [data-message-id="' + id + '"]');
        if (!item) return;
        const bubble = item.querySelector(".oq-message-bubble");
        if (bubble) {
            const meta = bubble.querySelector(".oq-meta");
            bubble.replaceChildren(mk("em", "oq-deleted", "🚫 This message was deleted"));
            if (meta) bubble.appendChild(meta);
            bubble.classList.remove("oq-emoji-only");
        }
        const rx = item.querySelector(".oq-rx");
        if (rx) rx.remove();
    }

    /* live deletes from the other side */
    let delChannel = null, delConv = null;
    async function watchDeletes(conversationId) {
        if (delConv === conversationId && delChannel) return;
        if (delChannel) { try { await supabaseClient.removeChannel(delChannel); } catch (e) { /* fine */ } }
        delConv = conversationId;
        try {
            delChannel = supabaseClient.channel("oq-del-" + conversationId)
                .on("postgres_changes", { event: "UPDATE", schema: "public", table: "messages", filter: "conversation_id=eq." + conversationId }, function (p) {
                    if (p.new && p.new.deleted_at) markDeleted(p.new.id);
                }).subscribe();
        } catch (e) { /* optional */ }
    }

    /* ---------- photo viewer ---------- */
    window.oqViewImage = function (url, name) {
        const layer = mk("div", "oq-viewer");
        const img = mk("img");
        img.src = url; img.alt = name || "Photo";
        const close = mk("button", "oq-viewer-x", "✕");
        close.type = "button"; close.setAttribute("aria-label", "Close");
        const save = mk("a", "oq-viewer-save", "⬇ Save");
        save.href = url; save.download = name || "photo";
        layer.append(img, close, save);
        function shut() { layer.remove(); }
        close.addEventListener("click", shut);
        layer.addEventListener("click", function (e) { if (e.target === layer) shut(); });
        document.body.appendChild(layer);
    };

    /* ---------- attach sheet + photo preview ---------- */
    function openAttachSheet() {
        const inputs = fileInputs();
        const fileIn = inputs[0], camIn = inputs[1];
        if (!fileIn) return;

        const layer = mk("div", "oq-sheet-layer");
        const sheet = mk("div", "oq-sheet");

        function option(icon, label, run) {
            const b = mk("button", "oq-sheet-opt");
            b.type = "button";
            b.append(mk("span", "oq-sheet-ico", icon), mk("span", "", label));
            b.addEventListener("click", function () { layer.remove(); run(); });
            return b;
        }

        sheet.append(
            option("🖼️", "Gallery", function () { fileIn.accept = "image/jpeg,image/png,image/webp"; fileIn.click(); }),
            option("📷", "Camera", function () { if (camIn) camIn.click(); }),
            option("📄", "Document (PDF)", function () { fileIn.accept = "application/pdf"; fileIn.click(); })
        );
        layer.appendChild(sheet);
        layer.addEventListener("click", function (e) { if (e.target === layer) layer.remove(); });
        document.body.appendChild(layer);
    }

    function paintPreview() {
        const f = form();
        if (!f) return;
        let bar = document.querySelector("#privateChatWindow .oq-preview");
        const file = fileInputs().map(function (i) { return i.files && i.files[0]; }).filter(Boolean)[0];
        if (!file) { if (bar) bar.remove(); return; }
        if (bar && bar.dataset.name === file.name + file.size) return;
        if (bar) bar.remove();

        bar = mk("div", "oq-preview");
        bar.dataset.name = file.name + file.size;
        if (/^image\//.test(file.type)) {
            const t = mk("img");
            t.src = URL.createObjectURL(file);
            bar.appendChild(t);
        } else {
            bar.appendChild(mk("span", "oq-preview-ico", file.type.indexOf("audio/") === 0 ? "🎤" : "📄"));
        }
        const info = mk("div", "oq-preview-info");
        info.append(mk("strong", "", file.type.indexOf("audio/") === 0 ? "Voice message" : file.name), mk("small", "", (file.size / 1024 < 1024 ? Math.round(file.size / 1024) + " KB" : (file.size / 1048576).toFixed(1) + " MB") + " · add a caption below, then send"));
        const x = mk("button", "oq-replybar-x", "✕");
        x.type = "button";
        x.addEventListener("click", function () { fileInputs().forEach(function (i) { i.value = ""; }); paintPreview(); updateSendMode(); });
        bar.append(info, x);
        f.parentNode.insertBefore(bar, f);
    }

    /* ---------- voice notes ---------- */
    let rec = null;

    function pickMime() {
        const list = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
        if (!window.MediaRecorder) return "";
        for (let i = 0; i < list.length; i++) { try { if (MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) { /* next */ } }
        return "";
    }

    function paintRec() {
        const f = form();
        let bar = document.querySelector("#privateChatWindow .oq-recbar");
        if (!rec) { if (bar) bar.remove(); if (f) f.classList.remove("oq-recording"); return; }
        if (!bar) {
            bar = mk("div", "oq-recbar");
            bar.append(mk("span", "oq-rec-dot", "●"), mk("span", "oq-rec-time", "0:00"), mk("span", "oq-rec-hint", "Recording… tap ➤ to send"));
            const del = mk("button", "oq-rec-cancel", "🗑️");
            del.type = "button"; del.setAttribute("aria-label", "Cancel recording");
            del.addEventListener("click", function () { stopRec(false); });
            bar.appendChild(del);
            f.parentNode.insertBefore(bar, f);
        }
        f.classList.add("oq-recording");
        const s = Math.floor((Date.now() - rec.t0) / 1000);
        bar.querySelector(".oq-rec-time").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    }

    async function startRec() {
        if (rec) return;
        if (!navigator.mediaDevices || !window.MediaRecorder) { toast("Voice messages are not supported on this phone."); return; }
        let stream;
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
        catch (e) { toast("Allow the microphone to send voice messages."); return; }

        const mime = pickMime();
        const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        rec = { recorder: recorder, stream: stream, chunks: [], t0: Date.now(), timer: null, send: false };
        recorder.ondataavailable = function (e) { if (e.data && e.data.size) rec.chunks.push(e.data); };
        recorder.start(250);
        rec.timer = setInterval(function () {
            paintRec();
            if (Date.now() - rec.t0 > 5 * 60 * 1000) stopRec(true);
        }, 400);
        paintRec();
        updateSendMode();
    }

    function stopRec(send) {
        if (!rec) return;
        const r = rec;
        r.send = !!send;
        clearInterval(r.timer);
        r.recorder.onstop = function () {
            r.stream.getTracks().forEach(function (t) { t.stop(); });
            if (!r.send) return;
            const base = (r.recorder.mimeType || "audio/webm").split(";")[0];
            const type = /^audio\/(webm|ogg|mp4|mpeg)$/.test(base) ? base : "audio/webm";
            const ext = type.split("/")[1] === "mpeg" ? "mp3" : type.split("/")[1];
            const file = new File(r.chunks, "voice-" + Date.now() + "." + ext, { type: type });
            if (file.size < 800) { toast("That was too short."); return; }
            const dt = new DataTransfer();
            dt.items.add(file);
            const ins = fileInputs();
            if (ins[0]) { ins[0].files = dt.files; }
            const f = form();
            if (f) f.requestSubmit();
        };
        rec = null;
        paintRec();
        try { r.recorder.stop(); } catch (e) { /* already stopped */ }
        updateSendMode();
    }

    /* mic when empty, send when there is something to send */
    function hasContent() {
        const i = inputEl();
        return !!(i && i.value.trim()) || fileInputs().some(function (x) { return x.files && x.files.length; });
    }
    function updateSendMode() {
        const f = form();
        if (!f) return;
        const send = f.querySelector("button.oq-wa-send");
        if (!send) return;
        const mic = !rec && !hasContent();
        const icon = mic ? "🎤" : "➤";
        if (send.textContent !== icon) send.textContent = icon;
        send.dataset.mode = mic ? "mic" : "send";
    }

    document.addEventListener("click", function (e) {
        const send = e.target.closest ? e.target.closest("button.oq-wa-send") : null;
        if (send) {
            if (send.dataset.mode === "mic") { e.preventDefault(); e.stopImmediatePropagation(); startRec(); return; }
            if (rec) { e.preventDefault(); e.stopImmediatePropagation(); stopRec(true); return; }
        }
        const clip = e.target.closest ? e.target.closest("#privateChatWindow .oq-composer-main .oq-composer-icon-btn") : null;
        if (clip && clip.getAttribute("aria-label") === "Attach file") {
            e.preventDefault(); e.stopImmediatePropagation();
            if (window.__oqCloseEmoji) window.__oqCloseEmoji();
            openAttachSheet();
        }
    }, true);

    document.addEventListener("input", function (e) { if (e.target && e.target.id === "privateMessageInput") updateSendMode(); });
    document.addEventListener("change", function (e) { if (e.target && e.target.type === "file" && e.target.closest("#privateChatWindow")) { paintPreview(); updateSendMode(); } });
    document.addEventListener("submit", function () { setTimeout(function () { updateSendMode(); paintPreview(); }, 400); setTimeout(function () { updateSendMode(); paintPreview(); }, 2500); }, true);

    /* ---------- bubble polish ---------- */
    const URL_RE = /(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g;

    function linkify(bubble) {
        if (bubble.dataset.oqLinks) return;
        bubble.dataset.oqLinks = "1";
        if (bubble.querySelector("button, img, audio")) return;
        bubble.childNodes.forEach(function (n) {
            if (n.nodeType !== 3 || !URL_RE.test(n.nodeValue)) return;
            URL_RE.lastIndex = 0;
            const frag = document.createDocumentFragment();
            let last = 0, m;
            const text = n.nodeValue;
            while ((m = URL_RE.exec(text))) {
                frag.appendChild(document.createTextNode(text.slice(last, m.index)));
                const a = mk("a", "oq-link", m[0]);
                a.href = m[0]; a.target = "_blank"; a.rel = "noopener noreferrer nofollow";
                frag.appendChild(a);
                last = m.index + m[0].length;
            }
            frag.appendChild(document.createTextNode(text.slice(last)));
            n.replaceWith(frag);
        });
    }

    const photoObs = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            photoObs.unobserve(en.target);
            if (!en.target.disabled) en.target.click();
        });
    }, { rootMargin: "200px" }) : null;

    function decorate(item) {

        const bubble = item.querySelector(".oq-message-bubble");
        if (!bubble) return;

        if (!bubble.querySelector(".oq-meta")) {
            const time = item.querySelector(".oq-message-time");
            const receipt = item.querySelector("[data-read-for]");
            if (time) {
                const meta = mk("span", "oq-meta");
                meta.appendChild(time);
                if (receipt) meta.appendChild(receipt);
                bubble.appendChild(meta);
            }
        }

        linkify(bubble);

        const file = bubble.querySelector('button[data-oq-type^="image/"]');
        if (file && !file.dataset.oqAuto && photoObs) {
            file.dataset.oqAuto = "1";
            photoObs.observe(file);
        }
    }

    function furnish() {
        const l = list();
        if (!l) return;

        l.querySelectorAll(":scope > .oq-message-item").forEach(decorate);

        if (!l.querySelector(".oq-enc-note")) {
            const note = mk("div", "oq-enc-note", "🔒 Messages are end-to-end encrypted. Only the people in this chat can read them.");
            l.insertBefore(note, l.firstChild);
        }

        if (!chat().querySelector(".oq-down")) {
            const down = mk("button", "oq-down hidden", "⌄");
            down.type = "button"; down.setAttribute("aria-label", "Scroll to latest");
            down.addEventListener("click", function () { l.scrollTo({ top: l.scrollHeight, behavior: "smooth" }); });
            chat().appendChild(down);
            l.addEventListener("scroll", function () {
                down.classList.toggle("hidden", l.scrollHeight - l.scrollTop - l.clientHeight < 240);
            }, { passive: true });
        }
        updateSendMode();
    }

    new MutationObserver(function () { if (chat() && list()) furnish(); }).observe(document.documentElement, { childList: true, subtree: true });

    /* remember which message the menu was opened for */
    document.addEventListener("click", function () {}, true);
    const origOpen = window.__oqOpenMenuHook;

    /* start watching deletes when a chat opens */
    const prevStart = window.oqaviraStartMessageHistory;
    if (typeof prevStart === "function") {
        const wrapped = function (conversationId) { watchDeletes(conversationId); return prevStart.apply(this, arguments); };
        window.oqaviraStartMessageHistory = wrapped;
        try { oqaviraStartMessageHistory = wrapped; } catch (e) { /* fine */ }
    }

})();


/* =========================================================
   OQAVIRA CHAT EXTRAS
   Chat list previews, forward, star, search in chat,
   message info, voice and video calls.
   Needs oqavira-chat-extras.sql for stars and calls.
   ========================================================= */
(function () {

    /* Calls use STUN (free). Many mobile networks also need a TURN server.
       To add one later, put its details here, for example:
       { urls: "turn:your-turn-server:3478", username: "user", credential: "pass" } */
    const ICE_SERVERS = [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" }
    ];

    const T = window.OqTools;

    function mk(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
    function toast(t) { if (T && T.toast) T.toast(t); }
    function missing(e) { return !!e && /PGRST202|PGRST205|42883|42P01|Could not find|does not exist/i.test(String(e.code) + " " + String(e.message)); }
    function say(e, fallback) {
        if (missing(e)) return "This needs oqavira-chat-extras.sql to be run in Supabase.";
        const m = String((e && e.message) || "");
        return /^OQAVIRA:/.test(m) ? m.replace(/^OQAVIRA:\s*/, "") : fallback;
    }
    async function myId() { try { const r = await supabaseClient.auth.getUser(); return r && r.data && r.data.user && r.data.user.id; } catch (e) { return null; } }
    function activeConv() { const w = document.getElementById("privateChatWindow"); return w ? { id: w.dataset.conversationId, other: w.dataset.recipientUserId } : {}; }
    function chatName() { const s = document.querySelector("#privateChatWindow .oq-chat-profile strong"); return s ? s.textContent : "this person"; }

    /* ---------- cached decrypt helpers ---------- */
    const keyCache = {};
    async function keyFor(convId) {
        if (!keyCache[convId]) keyCache[convId] = window.oqaviraGetConversationKey(convId).catch(function (e) { delete keyCache[convId]; throw e; });
        return keyCache[convId];
    }
    async function plain(msg) {
        const key = await keyFor(msg.conversation_id);
        return window.oqaviraDecryptMessage(msg.ciphertext, key);
    }
    function describe(text) {
        try {
            const p = JSON.parse(text);
            if (p && p.oqavira_attachment === 1) {
                const t = (p.attachment && p.attachment.type) || "";
                return (t.indexOf("audio/") === 0 ? "🎤 Voice message" : t.indexOf("image/") === 0 ? "📷 Photo" : "📎 " + ((p.attachment && p.attachment.name) || "Document")) + (p.caption ? " " + p.caption : "");
            }
            if (p && (p.oqavira_reply === 1 || p.oqavira_fwd === 1)) return String(p.text || "");
        } catch (e) { /* plain text */ }
        return text;
    }

    /* ---------- 1. chat list: last message preview ---------- */
    const previewing = new WeakSet();

    async function previewCard(card) {
        if (previewing.has(card) || !card.dataset.conversationId) return;
        previewing.add(card);
        const me = await myId();
        try {
            const r = await supabaseClient.from("messages").select("id,conversation_id,sender_id,ciphertext,created_at")
                .eq("conversation_id", card.dataset.conversationId).is("deleted_at", null)
                .order("created_at", { ascending: false }).limit(1);
            const msg = r.data && r.data[0];
            if (!msg) return;
            let text;
            try { text = describe(await plain(msg)); } catch (e) { text = "🔒 Message"; }
            const line = mk("div", "oq-conv-preview");
            line.textContent = (msg.sender_id === me ? "You: " : "") + String(text).replace(/\s+/g, " ").slice(0, 60);
            const details = card.querySelector(".conversation-details");
            if (details && !details.querySelector(".oq-conv-preview")) details.appendChild(line);
            if (Number(card.dataset.unread) > 0) card.classList.add("oq-unread");
        } catch (e) { /* previews are optional */ }
    }

    function sweepList() {
        document.querySelectorAll("#conversationsList .conversation-item").forEach(previewCard);
    }

    /* ---------- 2. menu extras: star, forward, info ---------- */
    let stars = {};
    let starConv = null;

    async function loadStars(convId) {
        starConv = convId; stars = {};
        try {
            const r = await supabaseClient.from("starred_messages").select("message_id").eq("conversation_id", convId);
            (r.data || []).forEach(function (x) { stars[x.message_id] = true; });
            paintStars();
        } catch (e) { /* optional */ }
    }

    function paintStars() {
        document.querySelectorAll("#privateMessageList .oq-message-item").forEach(function (item) {
            const meta = item.querySelector(".oq-meta");
            if (!meta) return;
            let star = meta.querySelector(".oq-star");
            if (stars[item.dataset.messageId]) {
                if (!star) { star = mk("span", "oq-star", "★"); meta.insertBefore(star, meta.firstChild); }
            } else if (star) star.remove();
        });
    }

    async function toggleStar(item) {
        const me = await myId(), id = item.dataset.messageId, conv = activeConv().id;
        if (!me || !id || !conv) return;
        const on = !stars[id];
        if (on) stars[id] = true; else delete stars[id];
        paintStars();
        const r = on
            ? await supabaseClient.from("starred_messages").upsert({ user_id: me, message_id: id, conversation_id: conv }, { onConflict: "user_id,message_id" })
            : await supabaseClient.from("starred_messages").delete().eq("user_id", me).eq("message_id", id);
        if (r.error) { if (on) delete stars[id]; else stars[id] = true; paintStars(); toast(say(r.error, "Could not star this message.")); }
        else toast(on ? "Starred ⭐" : "Removed from starred");
    }

    async function showInfo(item) {
        const sent = new Date(item.dataset.createdAt);
        const layer = mk("div", "oq-sheet-layer");
        const box = mk("div", "oq-sheet oq-info");
        box.append(mk("h3", "", "Message info"), mk("p", "", "Sent: " + sent.toLocaleString()));
        const read = mk("p", "", "Read: checking…");
        box.appendChild(read);
        layer.appendChild(box);
        layer.addEventListener("click", function (e) { if (e.target === layer) layer.remove(); });
        document.body.appendChild(layer);
        const me = await myId();
        const r = await supabaseClient.from("message_reads").select("user_id,read_at").eq("message_id", item.dataset.messageId);
        const other = (r.data || []).filter(function (x) { return x.user_id !== me; })[0];
        read.textContent = other && other.read_at ? "Read: " + new Date(other.read_at).toLocaleString() : "Read: not yet";
    }

    /* forward */
    async function sendInto(targetConv, targetUser, payload, me) {
        let key;
        try { key = await keyFor(targetConv); }
        catch (e) { throw new Error("No secure key for this chat yet. Open it once, then try again."); }
        const enc = await window.oqaviraEncryptMessage(payload, key);
        const r = await supabaseClient.from("messages").insert({ conversation_id: targetConv, sender_id: me, ciphertext: enc.ciphertext, encryption_version: enc.encryption_version });
        if (r.error) throw r.error;
    }

    async function buildForward(item, targetConv) {
        const raw = item._oqRaw || "";
        let p = null;
        try { p = JSON.parse(raw); } catch (e) { /* text */ }
        if (p && p.oqavira_attachment === 1) {
            const srcKey = await keyFor(item._oqConv);
            const dstKey = await keyFor(targetConv);
            const blob = await window.oqaviraDownloadAndDecryptAttachment(p.attachment, srcKey);
            const file = new File([blob], p.attachment.name, { type: p.attachment.type });
            const att = await window.oqaviraEncryptAndUploadAttachment(file, targetConv, dstKey);
            return JSON.stringify({ oqavira_attachment: 1, attachment: att, caption: p.caption || "", forwarded: true });
        }
        let text = raw;
        if (p && (p.oqavira_reply === 1 || p.oqavira_fwd === 1)) text = String(p.text || "");
        return JSON.stringify({ oqavira_fwd: 1, text: text });
    }

    async function openForward(item) {
        if (!document.querySelector("#conversationsList .conversation-item") && typeof loadConversations === "function") {
            try { await loadConversations(); } catch (e) { /* fine */ }
        }
        const cards = Array.from(document.querySelectorAll("#conversationsList .conversation-item")).filter(function (c) { return c.dataset.conversationId; });
        if (!cards.length) { toast("Open Messages once so your chats can load."); return; }

        const layer = mk("div", "oq-sheet-layer");
        const box = mk("div", "oq-sheet oq-fwd-box");
        box.appendChild(mk("h3", "", "Forward to…"));
        const chosen = {};
        const rows = mk("div", "oq-fwd-list");
        cards.forEach(function (c) {
            const row = mk("label", "oq-fwd-row");
            const cb = mk("input"); cb.type = "checkbox";
            cb.addEventListener("change", function () { if (cb.checked) chosen[c.dataset.conversationId] = c; else delete chosen[c.dataset.conversationId]; go.disabled = !Object.keys(chosen).length; });
            row.append(cb, mk("span", "", c.dataset.displayName || "OQAVIRA User"));
            rows.appendChild(row);
        });
        const go = mk("button", "btn btn-gold oq-at-wide", "Send");
        go.type = "button"; go.disabled = true;
        go.addEventListener("click", async function () {
            go.disabled = true; go.textContent = "Sending…";
            const me = await myId();
            let done = 0, fail = "";
            for (const id of Object.keys(chosen)) {
                try { await sendInto(id, chosen[id].dataset.otherUserId, await buildForward(item, id), me); done++; }
                catch (e) { fail = (e && e.message) || "Could not forward."; }
            }
            layer.remove();
            toast(done ? "Forwarded to " + done + (done === 1 ? " chat" : " chats") : fail);
        });
        box.append(rows, go);
        layer.appendChild(box);
        layer.addEventListener("click", function (e) { if (e.target === layer) layer.remove(); });
        document.body.appendChild(layer);
    }

    new MutationObserver(function () {
        const menu = document.querySelector(".oq-rx-menu:not(.big):not([data-oq-extras])");
        const item = window.__oqMenuItem;
        if (!menu || !item) return;
        menu.dataset.oqExtras = "1";
        function act(label, fn) {
            const b = mk("button", "oq-rx-act", label);
            b.type = "button";
            b.addEventListener("click", function () { const layer = menu.parentNode; if (layer) layer.remove(); fn(item); });
            menu.appendChild(b);
        }
        act(stars[item.dataset.messageId] ? "⭐ Unstar" : "⭐ Star", toggleStar);
        act("↪️ Forward", openForward);
        if (item.classList.contains("is-outgoing")) act("ℹ️ Info", showInfo);
    }).observe(document.body, { childList: true });

    /* ---------- 3. starred messages screen + calls screen ---------- */
    if (T) {
        T.register("starred", {
            title: "Starred messages", tagline: "Only you can see your stars",
            open: async function (body) {
                body.replaceChildren(mk("p", "oq-note", "Loading…"));
                const r = await supabaseClient.from("starred_messages").select("message_id,conversation_id,created_at").order("created_at", { ascending: false }).limit(60);
                if (r.error) { body.replaceChildren(mk("p", "oq-note", say(r.error, "Could not load."))); return; }
                if (!r.data.length) { body.replaceChildren(mk("p", "oq-note", "No starred messages yet. Press and hold a message and choose Star.")); return; }
                const ids = r.data.map(function (x) { return x.message_id; });
                const m = await supabaseClient.from("messages").select("id,conversation_id,sender_id,ciphertext,created_at").in("id", ids);
                const me = await myId();
                const byId = {}; (m.data || []).forEach(function (x) { byId[x.id] = x; });
                body.replaceChildren();
                for (const row of r.data) {
                    const msg = byId[row.message_id]; if (!msg) continue;
                    let text; try { text = describe(await plain(msg)); } catch (e) { text = "🔒 Cannot open on this phone"; }
                    const card = mk("div", "oq-at-card");
                    card.append(mk("strong", "", (msg.sender_id === me ? "You" : "Them") + " · " + new Date(msg.created_at).toLocaleDateString()), mk("p", "", text));
                    const un = mk("button", "btn btn-outline", "Remove star"); un.type = "button";
                    un.addEventListener("click", async function () { await supabaseClient.from("starred_messages").delete().eq("message_id", msg.id); card.remove(); });
                    card.appendChild(un);
                    body.appendChild(card);
                }
            }
        });

        T.register("calls", {
            title: "Calls", tagline: "Your recent voice and video calls",
            open: async function (body) {
                body.replaceChildren(mk("p", "oq-note", "Loading…"));
                const me = await myId();
                const r = await supabaseClient.from("call_logs").select("*").order("created_at", { ascending: false }).limit(40);
                if (r.error) { body.replaceChildren(mk("p", "oq-note", say(r.error, "Could not load."))); return; }
                if (!r.data.length) { body.replaceChildren(mk("p", "oq-note", "No calls yet.")); return; }
                body.replaceChildren();
                for (const c of r.data) {
                    const out = c.caller_id === me, other = out ? c.callee_id : c.caller_id;
                    let name = "OQAVIRA User";
                    try { const p = await supabaseClient.rpc("get_public_profiles", { p_user_id: other }); const x = p.data && p.data[0]; if (x) name = ((x.first_name || "") + " " + (x.last_name || "")).trim() || name; } catch (e) { /* fine */ }
                    const missed = !out && (c.status === "missed" || c.status === "cancelled");
                    const secs = c.answered_at && c.ended_at ? Math.round((new Date(c.ended_at) - new Date(c.answered_at)) / 1000) : 0;
                    const card = mk("div", "oq-at-card oq-call-row" + (missed ? " missed" : ""));
                    card.append(mk("strong", "", name),
                        mk("small", "", (out ? "↗ Outgoing " : "↙ Incoming ") + (c.kind === "video" ? "video" : "voice") + " · " + (missed ? "Missed" : c.status === "declined" ? "Declined" : secs ? Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0") : c.status) + " · " + new Date(c.created_at).toLocaleString()));
                    const back = mk("button", "btn btn-outline", c.kind === "video" ? "🎥 Call back" : "📞 Call back"); back.type = "button";
                    back.addEventListener("click", function () { T.close(); startCall(other, name, c.kind); });
                    card.appendChild(back);
                    body.appendChild(card);
                }
            }
        });
    }

    function addInboxButtons() {
        const head = document.querySelector("#messagesSection .oq-inbox-heading");
        if (!head || head.querySelector(".oq-inbox-extra") || !T) return;
        const wrap = mk("div", "oq-inbox-extra");
        [["⭐", "Starred messages", "starred"], ["📞", "Calls", "calls"]].forEach(function (x) {
            const b = mk("button", "oq-inbox-icon", x[0]); b.type = "button"; b.setAttribute("aria-label", x[1]);
            b.addEventListener("click", function () { T.open(x[2]); });
            wrap.appendChild(b);
        });
        head.insertBefore(wrap, head.querySelector("#newMessageBtn"));
    }

    /* ---------- 4. search inside a chat ---------- */
    window.oqChatSearch = function () {
        const win = document.getElementById("privateChatWindow");
        if (!win || win.querySelector(".oq-searchbar")) return;
        const bar = mk("div", "oq-searchbar");
        const input = mk("input"); input.type = "search"; input.placeholder = "Search in this chat";
        const count = mk("span", "oq-search-count", "");
        const up = mk("button", "", "▲"), down = mk("button", "", "▼"), x = mk("button", "", "✕");
        [up, down, x].forEach(function (b) { b.type = "button"; });
        bar.append(input, count, up, down, x);
        win.insertBefore(bar, document.getElementById("privateMessageList"));
        let hits = [], at = -1;

        function clear() { document.querySelectorAll("#privateMessageList .oq-hit, #privateMessageList .oq-hit-now").forEach(function (n) { n.classList.remove("oq-hit", "oq-hit-now"); }); }
        function jump(i) {
            if (!hits.length) return;
            at = (i + hits.length) % hits.length;
            hits.forEach(function (h) { h.classList.remove("oq-hit-now"); });
            hits[at].classList.add("oq-hit-now");
            hits[at].scrollIntoView({ behavior: "smooth", block: "center" });
            count.textContent = (at + 1) + "/" + hits.length;
        }
        input.addEventListener("input", function () {
            clear(); hits = []; at = -1;
            const q = input.value.trim().toLowerCase();
            if (!q) { count.textContent = ""; return; }
            document.querySelectorAll("#privateMessageList .oq-message-item .oq-message-bubble").forEach(function (b) {
                const c = b.cloneNode(true); c.querySelectorAll(".oq-meta").forEach(function (n) { n.remove(); });
                if ((c.textContent || "").toLowerCase().indexOf(q) >= 0) { b.classList.add("oq-hit"); hits.push(b); }
            });
            count.textContent = hits.length ? "" : "0";
            jump(hits.length - 1);
        });
        up.addEventListener("click", function () { jump(at - 1); });
        down.addEventListener("click", function () { jump(at + 1); });
        x.addEventListener("click", function () { clear(); bar.remove(); });
        input.focus();
    };

    /* ---------- 5. calls (WebRTC) ---------- */
    let call = null;         // the call in progress
    let watching = false;
    let ringTimer = null, ringCtx = null;

    function ringStart() {
        try {
            ringCtx = new (window.AudioContext || window.webkitAudioContext)();
            const beep = function () {
                if (!ringCtx) return;
                const o = ringCtx.createOscillator(), g = ringCtx.createGain();
                o.frequency.value = 480; g.gain.value = 0.08; o.connect(g); g.connect(ringCtx.destination);
                o.start(); o.stop(ringCtx.currentTime + 0.4);
            };
            beep(); ringTimer = setInterval(beep, 1800);
        } catch (e) { /* silent ring */ }
        try { navigator.vibrate && navigator.vibrate([400, 300, 400]); } catch (e) { /* fine */ }
    }
    function ringStop() {
        clearInterval(ringTimer); ringTimer = null;
        if (ringCtx) { try { ringCtx.close(); } catch (e) { /* fine */ } ringCtx = null; }
        try { navigator.vibrate && navigator.vibrate(0); } catch (e) { /* fine */ }
    }

    function callUi(title, sub, video) {
        let ui = document.querySelector(".oq-call");
        if (ui) ui.remove();
        ui = mk("div", "oq-call");
        const remote = mk("video", "oq-call-remote"); remote.autoplay = true; remote.playsInline = true;
        const local = mk("video", "oq-call-local"); local.autoplay = true; local.muted = true; local.playsInline = true;
        const info = mk("div", "oq-call-info"); info.append(mk("h2", "", title), mk("p", "oq-call-sub", sub));
        const actions = mk("div", "oq-call-actions");
        ui.append(remote, info, local, actions);
        if (!video) { local.classList.add("hidden"); ui.classList.add("voice"); }
        document.body.appendChild(ui);
        return { ui: ui, remote: remote, local: local, sub: info.querySelector(".oq-call-sub"), actions: actions, title: info.querySelector("h2") };
    }

    function cleanup(status) {
        ringStop();
        if (!call) return;
        const c = call; call = null;
        clearTimeout(c.timeout); clearInterval(c.timer);
        try { c.pc && c.pc.close(); } catch (e) { /* fine */ }
        try { c.stream && c.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* fine */ }
        if (c.channel) { try { supabaseClient.removeChannel(c.channel); } catch (e) { /* fine */ } }
        if (c.view) { if (status) { c.view.sub.textContent = status; setTimeout(function () { c.view.ui.remove(); }, 1200); } else c.view.ui.remove(); }
    }

    async function media(video) {
        if (!navigator.mediaDevices || !window.RTCPeerConnection) throw new Error("Calls are not supported on this phone.");
        try { return await navigator.mediaDevices.getUserMedia({ audio: true, video: video ? { facingMode: "user" } : false }); }
        catch (e) { throw new Error("Allow the microphone" + (video ? " and camera" : "") + " to make calls."); }
    }

    function buildPeer(c) {
        const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
        c.pc = pc;
        c.stream.getTracks().forEach(function (t) { pc.addTrack(t, c.stream); });
        pc.ontrack = function (e) { c.view.remote.srcObject = e.streams[0]; };
        pc.onicecandidate = function (e) { if (e.candidate) send(c, { type: "ice", candidate: e.candidate }); };
        pc.onconnectionstatechange = function () {
            if (pc.connectionState === "connected") connected(c);
            if (pc.connectionState === "failed") { toast("The call could not connect. The network may block calls."); hangUp(); }
        };
        return pc;
    }

    function send(c, payload) { try { c.channel.send({ type: "broadcast", event: "sig", payload: payload }); } catch (e) { /* fine */ } }

    function connected(c) {
        if (c.timer) return;
        c.t0 = Date.now(); c.view.ui.classList.add("live");
        c.timer = setInterval(function () { const s = Math.floor((Date.now() - c.t0) / 1000); c.view.sub.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }, 500);
    }

    function controls(c) {
        const a = c.view.actions; a.replaceChildren();
        const mute = mk("button", "oq-call-btn2", "🎙️"); mute.type = "button";
        mute.addEventListener("click", function () { const t = c.stream.getAudioTracks()[0]; if (t) { t.enabled = !t.enabled; mute.textContent = t.enabled ? "🎙️" : "🔇"; } });
        const end = mk("button", "oq-call-btn2 end", "📵"); end.type = "button";
        end.addEventListener("click", hangUp);
        a.append(mute);
        if (c.video) {
            const cam = mk("button", "oq-call-btn2", "📹"); cam.type = "button";
            cam.addEventListener("click", function () { const t = c.stream.getVideoTracks()[0]; if (t) { t.enabled = !t.enabled; cam.textContent = t.enabled ? "📹" : "🚫"; } });
            a.append(cam);
        }
        a.append(end);
    }

    async function listen(c, isCaller) {
        const queue = [];
        c.channel = supabaseClient.channel("oq-call-" + c.id, { config: { broadcast: { self: false } } });
        c.channel.on("broadcast", { event: "sig" }, async function (m) {
            const p = m && m.payload; if (!p || !call) return;
            try {
                if (p.type === "ready" && isCaller) {
                    const pc = buildPeer(c);
                    const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
                    send(c, { type: "offer", sdp: pc.localDescription });
                } else if (p.type === "offer" && !isCaller) {
                    const pc = c.pc || buildPeer(c);
                    await pc.setRemoteDescription(p.sdp);
                    queue.splice(0).forEach(function (x) { pc.addIceCandidate(x).catch(function () {}); });
                    const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
                    send(c, { type: "answer", sdp: pc.localDescription });
                } else if (p.type === "answer" && isCaller) {
                    await c.pc.setRemoteDescription(p.sdp);
                    queue.splice(0).forEach(function (x) { c.pc.addIceCandidate(x).catch(function () {}); });
                } else if (p.type === "ice") {
                    if (c.pc && c.pc.remoteDescription) c.pc.addIceCandidate(p.candidate).catch(function () {}); else queue.push(p.candidate);
                } else if (p.type === "bye") {
                    cleanup("Call ended");
                }
            } catch (e) { /* ignore a bad signal */ }
        });
        await new Promise(function (resolve) { c.channel.subscribe(function (s) { if (s === "SUBSCRIBED") resolve(); }); setTimeout(resolve, 4000); });
    }

    async function startCall(userId, name, kind) {
        if (call) { toast("You are already in a call."); return; }
        const video = kind === "video";
        let stream;
        try { stream = await media(video); } catch (e) { toast(e.message); return; }
        const r = await supabaseClient.rpc("start_call", { p_callee: userId, p_kind: kind });
        if (r.error) { stream.getTracks().forEach(function (t) { t.stop(); }); toast(say(r.error, "Could not start the call.")); return; }

        const c = call = { id: r.data, stream: stream, video: video, caller: true, view: callUi(name, "Calling…", video) };
        c.view.local.srcObject = stream;
        controls(c);
        await listen(c, true);
        c.timeout = setTimeout(async function () {
            if (call === c && !c.t0) { await supabaseClient.rpc("update_call", { p_id: c.id, p_status: "missed" }); cleanup("No answer"); }
        }, 45000);
    }

    async function hangUp() {
        const c = call; if (!c) return;
        send(c, { type: "bye" });
        const status = c.t0 ? "ended" : (c.caller ? "cancelled" : "declined");
        try { await supabaseClient.rpc("update_call", { p_id: c.id, p_status: status }); } catch (e) { /* fine */ }
        cleanup("Call ended");
    }

    function incoming(row, callerName) {
        if (call) { supabaseClient.rpc("update_call", { p_id: row.id, p_status: "declined" }); return; }
        const video = row.kind === "video";
        const c = call = { id: row.id, video: video, caller: false, view: callUi(callerName, "Incoming " + (video ? "video" : "voice") + " call…", false) };
        c.view.ui.classList.add("ringing");
        ringStart();
        const a = c.view.actions;
        const decline = mk("button", "oq-call-btn2 end", "📵"); decline.type = "button";
        const answer = mk("button", "oq-call-btn2 ok", "📞"); answer.type = "button";
        decline.addEventListener("click", hangUp);
        answer.addEventListener("click", async function () {
            ringStop(); c.view.ui.classList.remove("ringing");
            try { c.stream = await media(video); } catch (e) { toast(e.message); hangUp(); return; }
            if (video) { c.view.local.classList.remove("hidden"); c.view.ui.classList.remove("voice"); c.view.local.srcObject = c.stream; }
            c.view.sub.textContent = "Connecting…";
            controls(c);
            const r = await supabaseClient.rpc("update_call", { p_id: c.id, p_status: "answered" });
            if (r.error) { cleanup("Call ended"); return; }
            await listen(c, false);
            send(c, { type: "ready" });
        });
        a.append(decline, answer);
    }

    async function watchCalls() {
        if (watching) return;
        const me = await myId(); if (!me) return;
        watching = true;
        try {
            supabaseClient.channel("oq-calls-" + me)
                .on("postgres_changes", { event: "INSERT", schema: "public", table: "call_logs", filter: "callee_id=eq." + me }, async function (p) {
                    const row = p.new; if (!row || row.status !== "ringing") return;
                    let name = "OQAVIRA User";
                    try { const r = await supabaseClient.rpc("get_public_profiles", { p_user_id: row.caller_id }); const x = r.data && r.data[0]; if (x) name = ((x.first_name || "") + " " + (x.last_name || "")).trim() || name; } catch (e) { /* fine */ }
                    incoming(row, name);
                })
                .on("postgres_changes", { event: "UPDATE", schema: "public", table: "call_logs", filter: "callee_id=eq." + me }, function (p) {
                    if (call && p.new && p.new.id === call.id && /cancelled|missed|ended/.test(p.new.status)) cleanup(p.new.status === "ended" ? "Call ended" : "Missed call");
                })
                .on("postgres_changes", { event: "UPDATE", schema: "public", table: "call_logs", filter: "caller_id=eq." + me }, function (p) {
                    if (!call || !p.new || p.new.id !== call.id) return;
                    if (p.new.status === "declined") { toast("Call declined"); cleanup("Declined"); }
                    else if (p.new.status === "ended") cleanup("Call ended");
                })
                .subscribe();
        } catch (e) { watching = false; }
    }

    window.OqCalls = { start: startCall, hangUp: hangUp };

    function addCallButtons() {
        const header = document.querySelector("#privateChatWindow .oq-demo-chat-header");
        if (!header || header.querySelector(".oq-call-btns")) return;
        const wrap = mk("div", "oq-call-btns");
        [["📞", "Voice call", "voice"], ["🎥", "Video call", "video"]].forEach(function (x) {
            const b = mk("button", "oq-hdr-btn", x[0]); b.type = "button"; b.setAttribute("aria-label", x[1]);
            b.addEventListener("click", function () { const a = activeConv(); if (a.other) startCall(a.other, chatName(), x[2]); });
            wrap.appendChild(b);
        });
        const menu = header.querySelector(".oq-chat-more-wrap");
        if (menu) header.insertBefore(wrap, menu); else header.appendChild(wrap);
    }

    /* ---------- wiring ---------- */
    new MutationObserver(function () { addInboxButtons(); addCallButtons(); sweepList(); }).observe(document.documentElement, { childList: true, subtree: true });
    addInboxButtons();
    setInterval(function () { watchCalls(); }, 3000);
    setTimeout(watchCalls, 1500);

    const prev = window.oqaviraStartMessageHistory;
    if (typeof prev === "function") {
        const wrapped = function (conversationId) { loadStars(conversationId); return prev.apply(this, arguments); };
        window.oqaviraStartMessageHistory = wrapped;
        try { oqaviraStartMessageHistory = wrapped; } catch (e) { /* fine */ }
    }
    new MutationObserver(function () { if (starConv) paintStars(); }).observe(document.documentElement, { childList: true, subtree: true });

})();



/* =========================================================
   OQAVIRA PHONE NOTIFICATIONS (web push)
   Paste your PUBLIC key below after you make it with
   oqavira-vapid-keys.html. Until then nothing is shown.
   Needs oqavira-push.sql and the send-push Edge Function.
   ========================================================= */
(function () {

    const VAPID_PUBLIC_KEY = "BDbhr7TE04VdCawW7LJKdykW2PpIOyy2tqnt3aK_aE6MRjqees3nD-VlXykGuX2w5ojvw1P-IaWG-IGUmRBqh98";

    const KEY = window.OQ_VAPID_PUBLIC_KEY || VAPID_PUBLIC_KEY;
    const T = window.OqTools;

    function mk(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
    function toast(t) { if (T && T.toast) T.toast(t); }

    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;

    function keyBytes(b64) {
        const pad = "=".repeat((4 - (b64.length % 4)) % 4);
        const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
        return Uint8Array.from(raw, function (c) { return c.charCodeAt(0); });
    }

    async function registration() {
        return navigator.serviceWorker.ready;
    }

    async function current() {
        try { return await (await registration()).pushManager.getSubscription(); } catch (e) { return null; }
    }

    async function save(sub) {
        const j = sub.toJSON();
        const r = await supabaseClient.rpc("save_push_subscription", {
            p_endpoint: j.endpoint, p_p256dh: j.keys && j.keys.p256dh, p_auth: j.keys && j.keys.auth, p_agent: navigator.userAgent
        });
        if (r.error) throw r.error;
    }

    // ask the server which public key it uses, so the phone is always connected with the matching one
    let serverKeyCache = null;
    async function serverKey() {
        if (serverKeyCache) return serverKeyCache;
        try {
            const r = await supabaseClient.functions.invoke("send-push", { body: { type: "key" } });
            const k = r && r.data && r.data.key;
            if (!r.error && typeof k === "string" && k.length > 60) serverKeyCache = k;
        } catch (e) { /* use the key built into the app */ }
        return serverKeyCache;
    }
    function sameKey(buf, bytes) {
        try {
            const a = new Uint8Array(buf);
            if (a.length !== bytes.length) return false;
            for (let i = 0; i < a.length; i++) if (a[i] !== bytes[i]) return false;
            return true;
        } catch (e) { return true; }
    }

    async function turnOn() {
        if (!KEY) throw new Error("Notifications are not set up yet.");
        if (ios && !standalone) throw new Error("On iPhone, first add OQAVIRA to your Home Screen, then open it from there.");
        const perm = await Notification.requestPermission();
        if (perm !== "granted") throw new Error("Notifications are blocked. Allow them in your phone or browser settings for this site.");
        const reg = await registration();
        const bytes = keyBytes((await serverKey()) || KEY);
        let sub = await reg.pushManager.getSubscription();
        if (sub && sub.options && sub.options.applicationServerKey && !sameKey(sub.options.applicationServerKey, bytes)) {
            // this phone was connected with a different key: connect again with the right one
            try { await supabaseClient.from("push_subscriptions").delete().eq("endpoint", sub.endpoint); } catch (e) { /* fine */ }
            try { await sub.unsubscribe(); } catch (e) { /* fine */ }
            sub = null;
        }
        if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes });
        await save(sub);
        return sub;
    }

    async function turnOff() {
        const sub = await current();
        if (!sub) return;
        const endpoint = sub.endpoint;
        try { await sub.unsubscribe(); } catch (e) { /* fine */ }
        try { await supabaseClient.from("push_subscriptions").delete().eq("endpoint", endpoint); } catch (e) { /* fine */ }
    }

    let lastWhy = "";
    async function invokeTest() {
        const r = await supabaseClient.functions.invoke("send-push", { body: { type: "test" } });
        if (r.error) throw new Error("The test notification could not be sent. Check that the send-push function is deployed.");
        lastWhy = "";
        const errs = r.data && r.data.errors;
        if (Array.isArray(errs) && errs.length) {
            const e = errs[0];
            lastWhy = " Reason from the push service: " + (e.status ? e.status + " " : "") + String(e.message || "").slice(0, 120) + ".";
        }
        return !(r.data && r.data.sent === 0);
    }

    async function sendTest() {
        // 1) make sure this phone's connection is really saved on the server
        const sub = await current();
        if (sub) { try { await save(sub); } catch (e) { /* tried */ } }
        if (await invokeTest()) return;
        // 2) the saved connection was old or missing: connect this phone again and retry once
        try {
            await turnOff();
            await turnOn();
        } catch (e) { throw new Error("Could not reconnect notifications on this phone: " + ((e && e.message) || "try turning them off and on.")); }
        if (await invokeTest()) return;
        throw new Error("This phone is connected, but the server could not deliver to it." + (lastWhy || " Turn notifications off and on again, then retry.") + " If it still fails, the send-push function needs updating in Supabase.");
    }

    /* ----- card in My Profile ----- */
    async function paintCard(box) {
        const state = box.querySelector(".oq-push-state");
        const actions = box.querySelector(".oq-push-actions");
        actions.replaceChildren();

        if (!supported) { state.textContent = "This phone or browser cannot show notifications."; return; }
        if (ios && !standalone) { state.textContent = "On iPhone: tap Share, then Add to Home Screen, and open OQAVIRA from there to get notifications."; return; }

        const sub = await current();
        const on = Notification.permission === "granted" && !!sub;
        state.textContent = Notification.permission === "denied"
            ? "Notifications are blocked for this site. Allow them in your browser settings."
            : on ? "On. You will get alerts for messages, calls and updates, even when the app is closed."
                 : "Off. Turn on to get alerts for messages and calls when the app is closed.";

        function btn(label, cls, run) {
            const b = mk("button", cls, label); b.type = "button";
            b.addEventListener("click", async function () {
                b.disabled = true;
                try { await run(); } catch (e) { toast((e && e.message) || "Something went wrong."); }
                paintCard(box);
            });
            actions.appendChild(b);
        }

        if (on) {
            btn("Send a test notification", "btn btn-outline", async function () { await sendTest(); toast("Test notification sent. It should arrive in a moment."); });
            btn("Turn off", "btn btn-outline", async function () { await turnOff(); toast("Notifications are off on this phone."); });
        } else if (Notification.permission !== "denied") {
            btn("🔔 Turn on notifications", "btn btn-gold", async function () { await turnOn(); toast("Notifications are on ✅"); });
        }
    }

    function addCard() {
        if (!KEY) return;
        const panel = document.getElementById("profilePanel");
        if (!panel) return;
        const existing = panel.querySelector(".oq-push-box");
        if (existing) {
            // refresh if the state changed elsewhere (for example from the invitation banner)
            current().then(function (sub) {
                const sig = (supported ? Notification.permission : "x") + (sub ? "1" : "0");
                if (existing.dataset.sig !== sig) { existing.dataset.sig = sig; paintCard(existing); }
            });
            return;
        }
        const box = mk("div", "oq-privacy-box oq-push-box");
        box.append(mk("h3", "", "🔔 Notifications"), mk("p", "oq-push-state", ""), mk("div", "oq-push-actions"));
        const anchor = panel.querySelector(".profile-blocked") || panel.querySelector(".role-management");
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor); else panel.appendChild(box);
        paintCard(box);
    }

    /* ----- a polite one-time invitation ----- */
    const ASK_KEY = "oqPushAsked";
    async function invite() {
        if (!KEY || !supported || (ios && !standalone) || Notification.permission !== "default") return;
        const dash = document.getElementById("dashboard");
        if (!dash || dash.classList.contains("hidden") || document.querySelector(".oq-push-invite") || document.querySelector(".oq-welcome")) return;
        try { if (Date.now() - Number(localStorage.getItem(ASK_KEY) || 0) < 14 * 86400000) return; } catch (e) { return; }
        const u = await supabaseClient.auth.getUser().catch(function () { return null; });
        if (!u || !u.data || !u.data.user) return;

        const bar = mk("div", "oq-push-invite");
        bar.appendChild(mk("span", "", "🔔 Get alerts for messages and calls, even when the app is closed."));
        const yes = mk("button", "btn btn-gold", "Turn on"); yes.type = "button";
        const no = mk("button", "oq-push-no", "Not now"); no.type = "button";
        no.addEventListener("click", function () { try { localStorage.setItem(ASK_KEY, String(Date.now())); } catch (e) { /* fine */ } bar.remove(); });
        yes.addEventListener("click", async function () {
            try { await turnOn(); toast("Notifications are on ✅"); } catch (e) { toast((e && e.message) || "Could not turn on notifications."); }
            try { localStorage.setItem(ASK_KEY, String(Date.now())); } catch (e) { /* fine */ }
            bar.remove();
        });
        bar.append(yes, no);
        dash.insertBefore(bar, dash.firstChild);
    }

    /* keep this phone registered while permission stays granted */
    let synced = false;
    async function keepFresh() {
        if (synced || !KEY || !supported || Notification.permission !== "granted") return;
        const u = await supabaseClient.auth.getUser().catch(function () { return null; });
        if (!u || !u.data || !u.data.user) return;
        synced = true;
        try {
            await turnOn();   // re-connects with the server's key if this phone was connected with an older one
        } catch (e) { /* try again next visit */ }
    }

    /* opening the app from a notification */
    function openFromNotification(target) {
        const dash = document.getElementById("dashboard");
        if (!dash || dash.classList.contains("hidden")) return false;
        if (target === "alerts") {
            if (window.OqTools && window.OqTools.open) { window.OqTools.open("notifications"); return true; }
            return false;
        }
        const btn = document.getElementById("openMessagesBtn");
        if (btn) { btn.click(); return true; }
        return false;
    }

    let pendingOpen = ((location.search.match(/[?&]open=(messages|alerts)/) || [])[1]) || null;
    if (pendingOpen) { try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) { /* fine */ } }

    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.addEventListener("message", function (event) {
            const m = event.data && event.data.oq === "open" ? String(event.data.url).match(/open=(messages|alerts)/) : null;
            if (m) { if (!openFromNotification(m[1])) pendingOpen = m[1]; }
        });
    }

    setInterval(function () {
        addCard();
        invite();
        keepFresh();
        if (pendingOpen && openFromNotification(pendingOpen)) pendingOpen = null;
    }, 2500);

    window.OqPush = { turnOn: turnOn, turnOff: turnOff, test: sendTest, enabled: !!KEY };

})();


/* =====================================================
   PROFILE PHOTOS IN MESSAGING
   Shows each person's photo in the chat list, the people
   search and the chat header. Initials stay as the
   fallback for people who have no photo.
===================================================== */
(function () {

    const cache = new Map();   // userId -> Promise<string>

    function photoFor(userId) {

        if (!userId) return Promise.resolve("");
        if (cache.has(userId)) return cache.get(userId);

        const job = (async function () {
            try {
                const r = await supabaseClient.rpc("get_public_profiles", { p_user_id: userId });
                const row = Array.isArray(r.data) ? r.data[0] : r.data;
                if (row) return row.avatar_url || row.profile_photo_url || row.profile_image || "";
            } catch (e) { /* try the table next */ }
            try {
                const r2 = await supabaseClient.from("profiles")
                    .select("avatar_url").eq("user_id", userId).maybeSingle();
                if (r2.data && r2.data.avatar_url) return r2.data.avatar_url;
            } catch (e) { /* no photo */ }
            return "";
        })();

        cache.set(userId, job);
        return job;
    }

    function paint(box, userId) {

        if (!box || !userId) return;
        if (box.dataset.oqPhotoFor === userId) return;
        box.dataset.oqPhotoFor = userId;

        photoFor(userId).then(function (url) {
            if (!url || box.dataset.oqPhotoFor !== userId) return;
            if (box.querySelector(".oq-av-img, .user-search-photo")) return;

            const img = document.createElement("img");
            img.className = "oq-av-img";
            img.alt = "";
            img.loading = "lazy";
            img.addEventListener("error", function () { img.remove(); });
            img.src = url;
            box.appendChild(img);
        });
    }

    function sweep() {

        document.querySelectorAll("#conversationsList .conversation-item").forEach(function (card) {
            paint(card.querySelector(".conversation-avatar"), card.dataset.otherUserId);
        });

        document.querySelectorAll("#messageUserResults .conversation-item").forEach(function (card) {
            paint(card.querySelector(".user-search-avatar"), card.dataset.userId);
        });

        const chat = document.getElementById("privateChatWindow");
        if (chat && chat.dataset.recipientUserId) {
            paint(chat.querySelector(".oq-chat-profile .conversation-avatar"), chat.dataset.recipientUserId);
        }
    }

    let timer = null;
    function soon() {
        if (timer) return;
        timer = setTimeout(function () { timer = null; sweep(); }, 120);
    }

    function start() {
        const root = document.getElementById("messagesSection");
        if (!root) return;
        new MutationObserver(soon).observe(root, { childList: true, subtree: true });
        sweep();
    }

    window.OqAvatars = { photoFor: photoFor, sweep: sweep };

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
})();


/* =====================================================
   KEY HAND-OVER
   When you message someone who has not opened OQAVIRA on
   a phone yet, the message is sent straight away. This
   quietly gives them the chat key the moment they appear,
   so you do not have to do anything.
===================================================== */
(function () {

    const STORE = "oqPendingHandover";
    let busy = false;
    let timer = null;

    function read() {
        try { return JSON.parse(localStorage.getItem(STORE) || "{}"); } catch (e) { return {}; }
    }

    function write(map) {
        try { localStorage.setItem(STORE, JSON.stringify(map)); } catch (e) { /* fine */ }
    }

    async function giveKey(conversationId, recipientId) {
        // make sure this phone has the key in its local backup first
        try { await window.oqaviraGetConversationKey(conversationId, { localOnly: true }); } catch (e) { /* the next call says if it matters */ }
        return window.oqaviraAddDeviceToExistingConversation(conversationId, recipientId);
    }

    async function run() {

        if (busy || document.hidden) return;
        if (typeof window.oqaviraAddDeviceToExistingConversation !== "function") return;

        const map = read();
        const ids = Object.keys(map);
        if (!ids.length) return;

        busy = true;

        try {
            for (const id of ids) {

                const item = map[id];

                if (!item || Date.now() - item.at > 14 * 86400000) { delete map[id]; continue; }

                try {
                    const r = await giveKey(id, item.to);
                    if (r && (r.added > 0 || /already have/i.test(r.message || ""))) delete map[id];

                } catch (e) {
                    // "no registered device" just means they have not opened the app yet: keep waiting
                    if (!/no verified registered device/i.test(String((e && e.message) || ""))) {
                        item.fails = (item.fails || 0) + 1;
                        if (item.fails > 20) delete map[id];
                    }
                }
            }
        } finally {
            write(map);
            busy = false;
        }
    }

    function start() {
        if (timer) return;
        timer = setInterval(run, 20000);
        document.addEventListener("visibilitychange", function () { if (!document.hidden) run(); });
        setTimeout(run, 4000);
    }

    window.OqHandover = {
        add: function (conversationId, recipientId) {
            const map = read();
            map[conversationId] = { to: recipientId, at: Date.now(), fails: 0 };
            write(map);
            start();
        },
        run: run
    };

    start();
})();


/* =====================================================
   EMAIL CODE (OTP) AND PHONE NUMBER
   After signing up, the person types the 6-digit code we
   email them. Their phone number is saved once the account
   is open (one account per number).
===================================================== */
(function () {

    const form = document.getElementById("verifyForm");
    if (!form) return;

    const code = document.getElementById("verifyCode");
    const shown = document.getElementById("verifyEmailShown");
    const resend = document.getElementById("verifyResendBtn");
    const change = document.getElementById("verifyChangeBtn");
    const submit = document.getElementById("verifySubmitBtn");

    let email = "";
    let left = 0;
    let timer = null;

    function paintResend() {
        resend.disabled = left > 0;
        resend.textContent = left > 0 ? "Send a new code (" + left + "s)" : "Send a new code";
    }

    function cooldown(seconds) {
        left = seconds;
        paintResend();
        if (timer) clearInterval(timer);
        timer = setInterval(function () {
            left -= 1;
            paintResend();
            if (left <= 0) { clearInterval(timer); timer = null; }
        }, 1000);
    }

    async function sendCode() {
        if (!email || left > 0) return;
        cooldown(60);
        const r = await supabaseClient.auth.resend({ type: "signup", email: email });
        if (r.error) {
            showMessage(
                /rate|seconds|too many/i.test(r.error.message || "")
                    ? "Please wait a moment before asking for another code."
                    : (r.error.message || "Could not send a new code."),
                "error"
            );
        } else {
            showMessage("A new code is on its way to " + email + ".");
        }
    }

    function open(address, justSent) {
        if (address !== email) {          /* a different person or address starts fresh */
            left = 0;
            if (timer) { clearInterval(timer); timer = null; }
            paintResend();
        }
        email = address;
        shown.textContent = address;
        paintMailLink();
        code.value = "";
        showAuthCard(verifyCard);
        if (justSent) {
            cooldown(60);
            showMessage("Account created. Now enter the code we emailed you.");
        } else {
            showMessage("Please verify your email first. We are sending you a code.");
            sendCode();
        }
        setTimeout(function () { code.focus(); }, 200);
    }

    let idle = null;
    code.addEventListener("input", function () {
        code.value = code.value.replace(/\D/g, "").slice(0, 8);
        if (idle) { clearTimeout(idle); idle = null; }
        if (submit.disabled) return;
        if (code.value.length === 8) { form.requestSubmit(); return; }
        /* a 6-digit code: wait a moment in case more digits are coming */
        if (code.value.length === 6) {
            idle = setTimeout(function () { if (code.value.length === 6 && !submit.disabled) form.requestSubmit(); }, 1200);
        }
    });

    /* "Open my email" goes to the right inbox for the address used */
    function paintMailLink() {
        const a = document.getElementById("verifyOpenMail");
        if (!a) return;
        const d = (email.split("@")[1] || "").toLowerCase();
        const map = {
            "gmail.com": ["https://mail.google.com/mail/u/0/#inbox", true],
            "googlemail.com": ["https://mail.google.com/mail/u/0/#inbox", true],
            "yahoo.com": ["https://mail.yahoo.com/", true],
            "ymail.com": ["https://mail.yahoo.com/", true],
            "outlook.com": ["https://outlook.live.com/mail/0/inbox", true],
            "hotmail.com": ["https://outlook.live.com/mail/0/inbox", true],
            "live.com": ["https://outlook.live.com/mail/0/inbox", true]
        };
        const hit = map[d];
        a.hidden = !hit;
        if (hit) a.href = hit[0];
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        const token = code.value.replace(/\D/g, "");
        if (token.length < 6 || token.length > 8) { showMessage("Enter the code from your email.", "error"); return; }

        submit.disabled = true;
        submit.textContent = "Checking...";

        try {
            const r = await supabaseClient.auth.verifyOtp({ email: email, token: token, type: "signup" });
            if (r.error) {
                showMessage("That code is not right or has expired. Check the newest email, or send a new code.", "error");
            } else {
                showMessage("Email verified ✅ Opening your account...");
            }
        } catch (e) {
            showMessage("Could not check the code. Please try again.", "error");
        } finally {
            submit.disabled = false;
            submit.textContent = "Verify and Continue";
        }
    });

    resend.addEventListener("click", sendCode);

    change.addEventListener("click", function () {
        showAuthCard(registerCard);
    });

    // Switch this to true ONLY after email codes are set up (domain email + Supabase code template).
    // While it is false, sign-up keeps the normal "check your email" link message.
    const EMAIL_CODES_ON = true;
    if (EMAIL_CODES_ON) window.OqVerify = { open: open };

    /* save the phone number once the account is open */
    supabaseClient.auth.onAuthStateChange(function (event, session) {
        const user = session && session.user;
        if (!user || event !== "SIGNED_IN") return;
        const phone = user.user_metadata && user.user_metadata.phone;
        if (!phone) return;

        let done = false;
        try { done = localStorage.getItem("oqPhoneSaved:" + user.id) === phone; } catch (e) { /* fine */ }
        if (done) return;

        setTimeout(async function () {
            try {
                const r = await supabaseClient.rpc("oq_save_my_phone", { p_phone: phone });
                if (!r.error && (r.data === "ok" || r.data === "taken" || r.data === "exists")) {
                    try { localStorage.setItem("oqPhoneSaved:" + user.id, phone); } catch (e) { /* fine */ }
                }
            } catch (e) { /* SQL not installed yet: nothing to save */ }
        }, 1500);
    });
})();


/* =====================================================
   DELETE ACCOUNTS (super admin only)
   A "Delete account" button on a person's details, and a
   "Select several" mode in the users list. Always shows
   what will be removed first, asks for a reason, and asks
   you to type a word to confirm. Admins, moderators and
   yourself can never be deleted from here.
===================================================== */
(function () {

    const picked = new Set();     // user ids ticked in "select several"
    let selecting = false;

    const isSuper = function () {
        try { return typeof isSuperAdminUser !== "undefined" && isSuperAdminUser === true; } catch (e) { return false; }
    };

    try {
        if (typeof ADM_ACTION_LABELS === "object" && ADM_ACTION_LABELS) ADM_ACTION_LABELS.delete_user = "deleted an account";
        if (typeof ADM_ACTION_LABELS === "object" && ADM_ACTION_LABELS) ADM_ACTION_LABELS.remove_product = "removed a product";
    } catch (e) { /* label only */ }

    function el(tag, cls, text) {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text != null) node.textContent = text;
        return node;
    }

    function plural(n, one, many) { return n + " " + (n === 1 ? one : many); }

    /* ---------- the confirmation window ---------- */
    async function openDialog(ids) {

        ids = Array.from(new Set(ids));
        if (!ids.length) return;

        const overlay = el("div", "adm-overlay");
        const box = el("div", "adm-dialog oq-del-dialog");
        box.setAttribute("role", "dialog");
        box.setAttribute("aria-modal", "true");
        overlay.appendChild(box);
        document.body.appendChild(overlay);

        const close = function () { overlay.remove(); };
        overlay.addEventListener("click", function (e) { if (e.target === overlay && !box.dataset.busy) close(); });

        box.appendChild(el("h3", "", "Checking these accounts..."));

        let rows = [];
        try {
            const r = await supabaseClient.rpc("admin_delete_users_preview", { p_user_ids: ids });
            if (r.error) throw r.error;
            rows = r.data || [];
        } catch (e) {
            box.replaceChildren(
                el("h3", "", "Could not open this"),
                el("p", "adm-error", (e && e.message) || "Something went wrong. Is oqavira-delete-users.sql installed?")
            );
            const ok = el("button", "btn btn-outline", "Close");
            ok.type = "button";
            ok.addEventListener("click", close);
            box.appendChild(ok);
            return;
        }

        const deletable = rows.filter(function (r) { return !r.blocked_reason; });

        box.replaceChildren();
        box.appendChild(el("h3", "", deletable.length
            ? "Delete " + plural(deletable.length, "account", "accounts") + " permanently?"
            : "Nothing can be deleted here"));
        box.appendChild(el("p", "adm-note",
            "This removes the login, the profile and the person's data. It cannot be undone."));

        const list = el("div", "oq-del-list");
        rows.forEach(function (r) {
            const card = el("div", "oq-del-person" + (r.blocked_reason ? " oq-del-blocked" : ""));
            card.appendChild(el("strong", "", r.name || "Unnamed user"));
            card.appendChild(el("span", "adm-note", [r.username ? "@" + r.username : "", r.email || ""].filter(Boolean).join(" · ")));
            card.appendChild(el("span", "adm-note",
                plural(Number(r.posts) || 0, "post", "posts") + " · " +
                plural(Number(r.services) || 0, "service", "services") + " · " +
                plural(Number(r.jobs) || 0, "job", "jobs") + " · " +
                plural(Number(r.messages) || 0, "message", "messages")));
            if (r.blocked_reason) card.appendChild(el("span", "adm-pill adm-pill-warn", "Not deleted: " + r.blocked_reason));
            list.appendChild(card);
        });
        box.appendChild(list);

        const actions = el("div", "adm-actions");
        const cancel = el("button", "btn btn-outline", deletable.length ? "Cancel" : "Close");
        cancel.type = "button";
        cancel.addEventListener("click", close);

        if (!deletable.length) {
            actions.appendChild(cancel);
            box.appendChild(actions);
            return;
        }

        const reason = el("textarea", "adm-input");
        reason.rows = 2;
        reason.maxLength = 300;
        reason.placeholder = "Reason (saved in the audit log)";

        const word = deletable.length === 1
            ? (deletable[0].username || (deletable[0].email || "").split("@")[0] || "DELETE")
            : "DELETE";

        const confirmLabel = el("label", "adm-note", "Type " + word + " to confirm");
        const confirmInput = el("input", "adm-input");
        confirmInput.type = "text";
        confirmInput.autocomplete = "off";
        confirmInput.autocapitalize = "off";
        confirmInput.placeholder = word;

        const err = el("p", "adm-error");
        const go = el("button", "btn btn-danger", "Delete permanently");
        go.type = "button";
        go.disabled = true;

        const check = function () {
            go.disabled = !(reason.value.trim().length >= 3 &&
                confirmInput.value.trim().toLowerCase() === word.toLowerCase());
        };
        reason.addEventListener("input", check);
        confirmInput.addEventListener("input", check);

        actions.append(cancel, go);
        box.append(reason, confirmLabel, confirmInput, err, actions);

        go.addEventListener("click", async function () {

            if (go.disabled) return;
            box.dataset.busy = "1";
            go.disabled = true;
            cancel.disabled = true;
            go.textContent = "Deleting...";
            err.textContent = "";

            try {
                const r = await supabaseClient.rpc("admin_delete_users", {
                    p_user_ids: deletable.map(function (x) { return x.user_id; }),
                    p_reason: reason.value.trim()
                });
                if (r.error) throw r.error;

                const results = r.data || [];
                const names = {};
                rows.forEach(function (x) { names[x.user_id] = x.name || x.email || "Account"; });

                box.replaceChildren(el("h3", "", "Finished"));
                results.forEach(function (x) {
                    const line = el("p", x.ok ? "oq-del-ok" : "adm-error",
                        (x.ok ? "Deleted: " : "Not deleted: ") + (names[x.user_id] || "Account") + (x.ok ? "" : " - " + x.message));
                    box.appendChild(line);
                });

                const done = el("button", "btn btn-gold", "Done");
                done.type = "button";
                done.addEventListener("click", close);
                box.appendChild(done);

                results.forEach(function (x) { if (x.ok) picked.delete(x.user_id); });
                refreshAfter();

            } catch (e) {
                delete box.dataset.busy;
                err.textContent = (e && e.message) || "Could not delete. Please try again.";
                cancel.disabled = false;
                go.textContent = "Delete permanently";
                check();
            }
        });

        reason.focus();
    }

    function refreshAfter() {
        const details = document.getElementById("adminUserDetails");
        if (details) { details.replaceChildren(); details.classList.add("hidden"); }
        try { if (typeof searchAdminUsers === "function") searchAdminUsers(); } catch (e) { /* list refresh only */ }
        try { if (typeof loadAdminAudit === "function") loadAdminAudit(); } catch (e) { /* audit refresh only */ }
        paintBar();
    }

    /* ---------- single account: button on the details card ---------- */
    function addSingleButton() {

        const details = document.getElementById("adminUserDetails");
        if (!details || details.classList.contains("hidden") || !isSuper()) return;
        if (details.querySelector(".oq-del-single") || !details.children.length) return;

        let id = "";
        details.querySelectorAll("p").forEach(function (p) {
            const m = /Account ID:\s*([0-9a-f-]{36})/i.exec(p.textContent || "");
            if (m) id = m[1];
        });
        if (!id) return;

        const btn = el("button", "btn btn-outline oq-del-single", "Delete account...");
        btn.type = "button";
        btn.addEventListener("click", function () { openDialog([id]); });
        details.appendChild(btn);
    }

    /* ---------- several accounts: tick boxes in the list ---------- */
    function bar() {
        let b = document.getElementById("oqDelBar");
        if (b) return b;

        const list = document.getElementById("adminUsersList");
        if (!list || !list.parentNode) return null;

        b = el("div", "oq-del-bar");
        b.id = "oqDelBar";

        const toggle = el("button", "btn btn-outline oq-del-toggle", "Select several to delete");
        toggle.type = "button";
        toggle.addEventListener("click", function () {
            selecting = !selecting;
            if (!selecting) picked.clear();
            decorate();
            paintBar();
        });

        const count = el("span", "adm-note oq-del-count", "");
        const go = el("button", "btn btn-danger oq-del-go", "Delete selected");
        go.type = "button";
        go.addEventListener("click", function () { openDialog(Array.from(picked)); });

        b.append(toggle, count, go);
        list.parentNode.insertBefore(b, list);
        return b;
    }

    function paintBar() {
        const b = bar();
        if (!b) return;
        b.querySelector(".oq-del-toggle").textContent = selecting ? "Stop selecting" : "Select several to delete";
        const count = b.querySelector(".oq-del-count");
        const go = b.querySelector(".oq-del-go");
        count.textContent = selecting ? plural(picked.size, "person", "people") + " selected" : "";
        go.classList.toggle("hidden", !selecting);
        go.disabled = picked.size === 0;
        go.textContent = picked.size ? "Delete " + picked.size + " selected" : "Delete selected";
    }

    function decorate() {
        const list = document.getElementById("adminUsersList");
        if (!list) return;
        list.querySelectorAll("button.admin-user-result").forEach(function (row) {
            const id = row.dataset.userId;
            let box = row.querySelector("input.oq-del-check");
            if (selecting && id) {
                if (!box) {
                    box = document.createElement("input");
                    box.type = "checkbox";
                    box.className = "oq-del-check";
                    box.tabIndex = -1;
                    row.prepend(box);
                }
                box.checked = picked.has(id);
                row.classList.toggle("oq-del-picked", box.checked);
            } else if (box) {
                box.remove();
                row.classList.remove("oq-del-picked");
            }
        });
    }

    function watch() {

        const list = document.getElementById("adminUsersList");
        const details = document.getElementById("adminUserDetails");
        if (!list || !details) return false;

        /* in select mode a tap ticks the person instead of opening them */
        list.addEventListener("click", function (e) {
            if (!selecting) return;
            const row = e.target.closest && e.target.closest("button.admin-user-result");
            if (!row) return;
            e.preventDefault();
            e.stopPropagation();
            const id = row.dataset.userId;
            if (!id) return;
            if (picked.has(id)) picked.delete(id); else picked.add(id);
            decorate();
            paintBar();
        }, true);

        new MutationObserver(function () { if (selecting) decorate(); }).observe(list, { childList: true });
        new MutationObserver(addSingleButton).observe(details, { childList: true, attributes: true, attributeFilter: ["class"] });
        return true;
    }

    /* the bar only shows for a super admin, once that is known */
    function tick() {
        const dash = document.getElementById("adminDashboard");
        if (!dash || dash.classList.contains("hidden")) return;
        const show = isSuper();
        const b = bar();
        if (b) b.classList.toggle("hidden", !show);
        if (show) { paintBar(); addSingleButton(); }
    }

    function start() {
        if (!watch()) return;
        setInterval(tick, 1500);
    }

    window.OqDeleteUsers = { open: openDialog };

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
})();



/* =====================================================
   BUSINESS PRODUCTS
   Business owners post what they sell (photos, price,
   description). People find them on the business page and
   in "Latest products" at the top of the directory.
   Needs oqavira-products.sql.
===================================================== */
(function () {

    const BUCKET = "business-products";
    const MAX_PHOTOS = 4;

    function mk(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined && text !== null) n.textContent = text;
        return n;
    }
    function btn(label, cls, fn) {
        const b = mk("button", cls, label);
        b.type = "button";
        if (fn) b.addEventListener("click", fn);
        return b;
    }
    function toast(t) {
        if (window.OqTools && OqTools.toast) OqTools.toast(t); else alert(t);
    }
    function safeUrl(u) {
        try { const x = new URL(u); return (x.protocol === "https:" || x.protocol === "http:") ? x.href : ""; } catch (e) { return ""; }
    }
    function money(p) {
        if (p === null || p === undefined || p === "") return "Price on request";
        const n = Number(p);
        if (!isFinite(n)) return "Price on request";
        return "₦" + n.toLocaleString("en-NG", { maximumFractionDigits: 2 });
    }
    function phoneDigits(raw) {
        let d = String(raw || "").replace(/[^\d]/g, "");
        if (!d) return "";
        if (d.startsWith("00")) d = d.slice(2);
        if (d.startsWith("0")) d = "234" + d.slice(1);
        return d;
    }
    function missing(error) {
        return !!error && /42P01|PGRST205|does not exist|schema cache/i.test(String(error.code || "") + " " + String(error.message || ""));
    }
    async function me() {
        const r = await supabaseClient.auth.getUser();
        if (!r.data || !r.data.user) throw new Error("Please sign in first.");
        return r.data.user;
    }

    /* ---------- overlay ---------- */
    let overlay = null;
    function openOverlay(title, onClose) {
        closeOverlay();
        overlay = mk("div", "oq-prod-overlay");
        const box = mk("div", "oq-prod-sheet");
        const head = mk("div", "oq-prod-sheet-head");
        head.append(mk("h3", "", title), btn("✕", "oq-prod-x", closeOverlay));
        head.lastChild.setAttribute("aria-label", "Close");
        const body = mk("div", "oq-prod-sheet-body");
        box.append(head, body);
        overlay.appendChild(box);
        overlay.addEventListener("click", function (e) { if (e.target === overlay) closeOverlay(); });
        overlay._onClose = onClose;
        document.body.appendChild(overlay);
        document.body.classList.add("oq-prod-lock");
        return body;
    }
    function closeOverlay() {
        if (!overlay) return;
        const cb = overlay._onClose;
        overlay.remove();
        overlay = null;
        document.body.classList.remove("oq-prod-lock");
        if (cb) { try { cb(); } catch (e) { /* fine */ } }
    }

    /* ---------- photos ---------- */
    function shrink(file) {
        return new Promise(function (resolve, reject) {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = function () {
                const max = 1100;
                const k = Math.min(1, max / Math.max(img.width, img.height));
                const w = Math.max(1, Math.round(img.width * k)), h = Math.max(1, Math.round(img.height * k));
                const c = document.createElement("canvas");
                c.width = w; c.height = h;
                c.getContext("2d").drawImage(img, 0, 0, w, h);
                URL.revokeObjectURL(url);
                c.toBlob(function (b) { b ? resolve(b) : reject(new Error("Could not read that photo.")); }, "image/jpeg", 0.82);
            };
            img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("That file is not a photo.")); };
            img.src = url;
        });
    }
    function pathOf(url) {
        const m = String(url).split("/" + BUCKET + "/");
        return m.length > 1 ? decodeURIComponent(m[1].split("?")[0]) : "";
    }

    /* ---------- product card ---------- */
    function cardFor(p, onOpen) {
        const c = mk("button", "oq-prod-card");
        c.type = "button";
        const pic = mk("div", "oq-prod-pic");
        const first = safeUrl((p.images || [])[0]);
        if (first) { const i = mk("img"); i.src = first; i.alt = ""; i.loading = "lazy"; pic.appendChild(i); }
        else pic.textContent = "🛍️";
        if (p.in_stock === false) pic.appendChild(mk("span", "oq-prod-sold", "Sold out"));
        c.append(pic, mk("div", "oq-prod-name", p.title), mk("div", "oq-prod-price", money(p.price)));
        if (p.businesses && p.businesses.name) c.appendChild(mk("div", "oq-prod-by", p.businesses.name));
        c.addEventListener("click", function () { onOpen(p); });
        return c;
    }

    /* ---------- one product, full view ---------- */
    function showProduct(p, biz) {
        const body = openOverlay(p.title);
        const photos = (p.images || []).map(safeUrl).filter(Boolean);

        const main = mk("div", "oq-prod-main");
        const big = mk("img"); big.alt = "";
        if (photos[0]) { big.src = photos[0]; main.appendChild(big); } else { main.textContent = "🛍️"; main.classList.add("oq-prod-nopic"); }
        body.appendChild(main);
        if (photos.length > 1) {
            const strip = mk("div", "oq-prod-thumbs");
            photos.forEach(function (u) {
                const t = mk("img"); t.src = u; t.alt = "";
                t.addEventListener("click", function () { big.src = u; });
                strip.appendChild(t);
            });
            body.appendChild(strip);
        }

        const price = mk("div", "oq-prod-price oq-prod-price-big", money(p.price));
        body.appendChild(price);
        if (p.in_stock === false) body.appendChild(mk("div", "oq-prod-soldline", "This item is sold out right now."));
        if (p.description) body.appendChild(mk("p", "oq-prod-desc", p.description));

        const b = biz || p.businesses || {};
        const place = [b.city, b.state].filter(Boolean).join(", ");
        const seller = mk("div", "oq-prod-seller");
        seller.append(mk("strong", "", b.name || "Seller"), mk("span", "", place ? "📍 " + place : ""));
        body.appendChild(seller);

        const acts = mk("div", "oq-prod-acts");
        const phone = phoneDigits(b.phone);
        if (phone) {
            acts.appendChild(btn("💬 WhatsApp", "btn btn-gold", function () {
                const msg = "Hello " + (b.name || "") + ", I saw \"" + p.title + "\" (" + money(p.price) + ") on OQAVIRA. Is it available?";
                window.open("https://wa.me/" + phone + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
            }));
            acts.appendChild(btn("📞 Call", "btn btn-outline", function () { window.location.href = "tel:+" + phone; }));
        }
        const full = (typeof availableBusinesses !== "undefined" && availableBusinesses.find(function (x) { return x.id === (b.id || p.business_id); })) || null;
        if (full && typeof openBusinessDetails === "function") {
            acts.appendChild(btn("🏢 View business", "btn btn-outline", function () { closeOverlay(); openBusinessDetails(full); }));
        }
        acts.appendChild(btn("↗ Share", "btn btn-outline", async function () {
            const text = p.title + " - " + money(p.price) + " on OQAVIRA";
            const url = location.origin && location.origin !== "null" ? location.origin : location.href;
            try {
                if (navigator.share) await navigator.share({ title: p.title, text: text, url: url });
                else { await navigator.clipboard.writeText(text + " " + url); toast("Copied. Paste it anywhere to share."); }
            } catch (e) { /* cancelled */ }
        }));
        body.appendChild(acts);

        const ownerId = b.owner_id || p.owner_id;
        if (typeof makeReportButton === "function" && (b.id || p.business_id)) {
            const rep = mk("div", "oq-prod-report");
            rep.appendChild(makeReportButton("business", b.id || p.business_id, ownerId));
            rep.appendChild(mk("small", "", "Something wrong with this seller? Report it."));
            body.appendChild(rep);
        }
    }

    /* ---------- grid on a business page ---------- */
    async function renderFor(business, box) {
        box.replaceChildren();
        let r;
        try {
            r = await supabaseClient.from("business_products")
                .select("id, business_id, owner_id, title, description, price, images, in_stock, created_at")
                .eq("business_id", business.id)
                .order("created_at", { ascending: false })
                .limit(60);
        } catch (e) { return; }
        if (r.error || !r.data || !r.data.length) return;       // nothing to show (or not switched on yet)
        box.appendChild(mk("h3", "oq-prod-heading", "🛍️ Products (" + r.data.length + ")"));
        const grid = mk("div", "oq-prod-grid");
        r.data.forEach(function (p) { grid.appendChild(cardFor(p, function (x) { showProduct(x, business); })); });
        box.appendChild(grid);
    }

    /* ---------- "Latest products" strip at the top of the directory ---------- */
    let feed = [];
    let feedBox = null;

    function paintFeed() {
        if (!feedBox) return;
        feedBox.replaceChildren();
        const q = ((document.getElementById("businessSearchInput") || {}).value || "").trim().toLowerCase();
        const items = feed.filter(function (p) {
            if (!q) return true;
            return String(p.title || "").toLowerCase().includes(q) ||
                   String(p.description || "").toLowerCase().includes(q) ||
                   String((p.businesses && p.businesses.name) || "").toLowerCase().includes(q);
        });
        if (!feed.length) { feedBox.classList.add("hidden"); return; }
        feedBox.classList.remove("hidden");
        feedBox.appendChild(mk("h3", "oq-prod-heading", q ? "🛍️ Products matching your search" : "🛍️ Latest products"));
        if (!items.length) { feedBox.appendChild(mk("p", "oq-prod-none", "No products match your search.")); return; }
        const row = mk("div", "oq-prod-row");
        items.slice(0, 30).forEach(function (p) {
            row.appendChild(cardFor(p, function (x) { showProduct(x, x.businesses); }));
        });
        feedBox.appendChild(row);
    }

    async function loadFeed() {
        const section = document.getElementById("businessMarketplace");
        const anchor = section && section.querySelector(".biz-list-container");
        if (!anchor) return;
        if (!feedBox || !feedBox.isConnected) {
            feedBox = mk("div", "oq-prod-feed hidden");
            anchor.parentNode.insertBefore(feedBox, anchor);
            const s = document.getElementById("businessSearchInput");
            if (s) s.addEventListener("input", paintFeed);
        }
        try {
            const r = await supabaseClient.from("business_products")
                .select("id, business_id, owner_id, title, description, price, images, in_stock, created_at, " +
                        "businesses(id, owner_id, name, phone, city, state)")
                .order("created_at", { ascending: false })
                .limit(40);
            feed = (!r.error && r.data) ? r.data.filter(function (p) { return p.businesses; }) : [];
        } catch (e) { feed = []; }
        paintFeed();
    }

    /* ---------- the owner's product manager ---------- */
    async function manage(business) {
        const body = openOverlay("📦 Products · " + business.name, loadFeed);
        const msg = mk("p", "oq-prod-msg");
        const list = mk("div", "oq-prod-mine");
        body.append(
            mk("p", "oq-prod-help", "Post what you sell. Customers see it on your business page and in Latest products."),
            btn("+ Add a product", "btn btn-gold btn-full", function () { form(business, null, refresh); }),
            msg, list
        );

        async function refresh() {
            // the sheet may have been reused for the form; rebuild it
            if (!overlay || !body.isConnected) { return manage(business); }
            list.replaceChildren(mk("p", "", "Loading..."));
            const r = await supabaseClient.from("business_products")
                .select("*").eq("business_id", business.id).order("created_at", { ascending: false });
            list.replaceChildren();
            if (r.error) {
                list.appendChild(mk("p", "oq-prod-bad", missing(r.error)
                    ? "Products are not switched on yet. Please try again later."
                    : "Could not load your products."));
                return;
            }
            if (!r.data.length) { list.appendChild(mk("p", "oq-prod-none", "You have not posted any products yet.")); return; }
            r.data.forEach(function (p) {
                const row = mk("div", "oq-prod-mine-row");
                const pic = mk("div", "oq-prod-mine-pic");
                const u = safeUrl((p.images || [])[0]);
                if (u) { const i = mk("img"); i.src = u; i.alt = ""; pic.appendChild(i); } else pic.textContent = "🛍️";
                const info = mk("div", "oq-prod-mine-info");
                info.append(mk("strong", "", p.title), mk("span", "", money(p.price) + (p.in_stock ? "" : " · Sold out")));
                const acts = mk("div", "oq-prod-mine-acts");
                acts.append(
                    btn("Edit", "btn btn-outline", function () { form(business, p, refresh); }),
                    btn(p.in_stock ? "Mark sold out" : "Back in stock", "btn btn-outline", async function () {
                        const u2 = await supabaseClient.from("business_products").update({ in_stock: !p.in_stock }).eq("id", p.id);
                        if (u2.error) toast("Could not update. Try again."); else refresh();
                    }),
                    btn("Delete", "btn btn-outline", async function () {
                        if (!confirm("Delete \"" + p.title + "\"? This cannot be undone.")) return;
                        const d = await supabaseClient.from("business_products").delete().eq("id", p.id);
                        if (d.error) { toast("Could not delete. Try again."); return; }
                        const paths = (p.images || []).map(pathOf).filter(Boolean);
                        if (paths.length) { try { await supabaseClient.storage.from(BUCKET).remove(paths); } catch (e) { /* fine */ } }
                        refresh();
                    })
                );
                row.append(pic, info, acts);
                list.appendChild(row);
            });
        }
        refresh();
    }

    /* ---------- add / edit form ---------- */
    function form(business, product, done) {
        const body = openOverlay(product ? "Edit product" : "Add a product", function () { /* back to list handled by done */ });
        const slots = (product && product.images ? product.images : []).map(function (u) { return { url: u }; });

        const f = mk("form", "oq-prod-form");
        function field(label, el) { const w = mk("label", "oq-prod-field"); w.append(mk("span", "", label), el); return w; }

        const title = mk("input"); title.type = "text"; title.maxLength = 80; title.required = true; title.placeholder = "e.g. Ankara fabric, 6 yards";
        title.value = product ? product.title : "";
        const price = mk("input"); price.type = "number"; price.min = "0"; price.step = "any"; price.inputMode = "decimal"; price.placeholder = "Leave empty for \"Price on request\"";
        price.value = product && product.price !== null && product.price !== undefined ? product.price : "";
        const desc = mk("textarea"); desc.maxLength = 800; desc.rows = 4; desc.placeholder = "Size, colour, condition, delivery, anything a buyer should know";
        desc.value = product && product.description ? product.description : "";

        const photoBox = mk("div", "oq-prod-photos");
        const pick = mk("input"); pick.type = "file"; pick.accept = "image/*"; pick.multiple = true; pick.className = "hidden";
        function paintPhotos() {
            photoBox.replaceChildren();
            slots.forEach(function (s, i) {
                const t = mk("div", "oq-prod-ph");
                const im = mk("img"); im.alt = ""; im.src = s.url || s.preview;
                const x = btn("✕", "oq-prod-ph-x", function () { if (s.preview) URL.revokeObjectURL(s.preview); slots.splice(i, 1); paintPhotos(); });
                x.setAttribute("aria-label", "Remove photo");
                t.append(im, x);
                photoBox.appendChild(t);
            });
            if (slots.length < MAX_PHOTOS) photoBox.appendChild(btn("📷 Add photo", "oq-prod-ph-add", function () { pick.click(); }));
        }
        pick.addEventListener("change", function () {
            Array.from(pick.files || []).forEach(function (file) {
                if (slots.length >= MAX_PHOTOS) return;
                if (!/^image\//.test(file.type)) return;
                slots.push({ file: file, preview: URL.createObjectURL(file) });
            });
            pick.value = "";
            paintPhotos();
        });
        paintPhotos();

        const msg = mk("p", "oq-prod-msg");
        const save = mk("button", "btn btn-gold btn-full", product ? "Save changes" : "Post product");
        save.type = "submit";
        const cancel = btn("Cancel", "btn btn-outline btn-full", function () { closeOverlay(); manage(business); });

        f.append(
            field("Product name", title),
            field("Price in ₦ (optional)", price),
            field("Description", desc),
            field("Photos (up to " + MAX_PHOTOS + ")", photoBox),
            pick, msg, save, cancel
        );
        body.appendChild(f);

        f.addEventListener("submit", async function (e) {
            e.preventDefault();
            msg.className = "oq-prod-msg";
            const name = title.value.trim();
            if (name.length < 2) { msg.textContent = "Please enter the product name."; msg.classList.add("oq-prod-bad"); return; }
            if (!slots.length) { msg.textContent = "Please add at least one photo."; msg.classList.add("oq-prod-bad"); return; }
            save.disabled = true; cancel.disabled = true;
            msg.textContent = "Saving...";
            try {
                const user = await me();
                const urls = [];
                for (let i = 0; i < slots.length; i++) {
                    const s = slots[i];
                    if (s.url) { urls.push(s.url); continue; }
                    msg.textContent = "Uploading photo " + (i + 1) + " of " + slots.length + "...";
                    const blob = await shrink(s.file);
                    const path = user.id + "/" + Date.now() + "-" + i + "-" + Math.random().toString(36).slice(2, 7) + ".jpg";
                    const up = await supabaseClient.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg" });
                    if (up.error) throw up.error;
                    urls.push(supabaseClient.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
                }
                const row = {
                    title: name,
                    description: desc.value.trim() || null,
                    price: price.value === "" ? null : Number(price.value),
                    images: urls
                };
                msg.textContent = "Saving...";
                let r;
                if (product) {
                    r = await supabaseClient.from("business_products").update(row).eq("id", product.id).eq("owner_id", user.id);
                } else {
                    r = await supabaseClient.from("business_products").insert(Object.assign({ business_id: business.id, owner_id: user.id, in_stock: true }, row));
                }
                if (r.error) throw r.error;
                if (product) {
                    const gone = (product.images || []).filter(function (u) { return urls.indexOf(u) < 0; }).map(pathOf).filter(Boolean);
                    if (gone.length) { try { await supabaseClient.storage.from(BUCKET).remove(gone); } catch (er) { /* fine */ } }
                }
                slots.forEach(function (s) { if (s.preview) URL.revokeObjectURL(s.preview); });
                toast(product ? "Saved ✅" : "Your product is live ✅");
                closeOverlay();
                manage(business);
            } catch (err) {
                console.error("Product save error:", err);
                const text = String((err && err.message) || "");
                msg.textContent = missing(err) ? "Products are not switched on yet. Please try again later."
                    : /row-level security|violates/i.test(text) ? "Only approved businesses can post products."
                    : /Bucket not found/i.test(text) ? "Photo storage is not set up yet. Please try again later."
                    : text || "Could not save. Please try again.";
                msg.classList.add("oq-prod-bad");
                save.disabled = false; cancel.disabled = false;
            }
        });
    }

    /* ---------- admin: review and remove products ---------- */
    let adminItems = [];
    function adminPaint(list, q) {
        list.replaceChildren();
        const words = String(q || "").trim().toLowerCase();
        const items = adminItems.filter(function (p) {
            return !words || String(p.title || "").toLowerCase().includes(words) ||
                String((p.businesses && p.businesses.name) || "").toLowerCase().includes(words);
        });
        if (!items.length) { list.appendChild(mk("p", "oq-prod-none", adminItems.length ? "No products match your search." : "No products have been posted yet.")); return; }
        items.forEach(function (p) {
            const row = mk("div", "oq-prod-mine-row");
            const pic = mk("div", "oq-prod-mine-pic");
            const u = safeUrl((p.images || [])[0]);
            if (u) { const i = mk("img"); i.src = u; i.alt = ""; pic.appendChild(i); } else pic.textContent = "🛍️";
            const info = mk("div", "oq-prod-mine-info");
            const biz = p.businesses || {};
            info.append(
                mk("strong", "", p.title),
                mk("span", "", money(p.price) + (p.in_stock ? "" : " · Sold out")),
                mk("span", "", (biz.name || "Unknown business") + " · " + new Date(p.created_at).toLocaleDateString("en-NG"))
            );
            const acts = mk("div", "oq-prod-mine-acts");
            acts.appendChild(btn("View", "btn btn-outline", function () { showProduct(p, biz.id ? biz : null); }));
            acts.appendChild(btn("Remove...", "btn btn-outline", async function () {
                if (typeof askAdminReason !== "function") return;
                const reason = await askAdminReason({
                    title: "Remove this product?",
                    message: "It disappears for everyone. The owner can post it again if it follows the rules.",
                    confirmText: "Remove",
                    danger: true,
                    quick: ["Not allowed on OQAVIRA", "Scam or fake", "Misleading photos or price", "Duplicate or spam"]
                });
                if (reason === null) return;
                const d = await supabaseClient.from("business_products").delete().eq("id", p.id).select("id");
                if (d.error || !d.data || !d.data.length) { toast("Could not remove it. Try again."); return; }
                try { await supabaseClient.rpc("oq_log_admin", { p_action: "remove_product", p_type: "product", p_target: String(p.id), p_detail: (p.title + " | " + (biz.name || "") + " | " + reason).slice(0, 300) }); } catch (e) { /* log is best effort */ }
                const paths = (p.images || []).map(pathOf).filter(Boolean);
                if (paths.length) { try { await supabaseClient.storage.from(BUCKET).remove(paths); } catch (e) { /* fine */ } }
                adminItems = adminItems.filter(function (x) { return x.id !== p.id; });
                toast("Product removed.");
                const c = document.getElementById("adminProductCount");
                if (c) c.textContent = adminItems.length + " Products";
                adminPaint(list, (document.getElementById("adminProductSearch") || {}).value);
                if (typeof loadAdminAudit === "function") { try { loadAdminAudit(); } catch (e) { /* fine */ } }
            }));
            row.append(pic, info, acts);
            list.appendChild(row);
        });
    }

    async function adminLoad() {
        const list = document.getElementById("adminProductsList");
        if (!list) return;
        const search = document.getElementById("adminProductSearch");
        if (search && !search.dataset.bound) { search.dataset.bound = "1"; search.addEventListener("input", function () { adminPaint(list, search.value); }); }
        list.replaceChildren(mk("p", "", "Loading..."));
        const r = await supabaseClient.from("business_products")
            .select("id, business_id, owner_id, title, description, price, images, in_stock, created_at, businesses(id, owner_id, name, phone, city, state)")
            .order("created_at", { ascending: false }).limit(150);
        if (r.error) {
            list.replaceChildren(mk("p", "oq-prod-bad", missing(r.error) ? "Products are not switched on yet. Run oqavira-products.sql first." : "Could not load products."));
            return;
        }
        adminItems = r.data || [];
        const c = document.getElementById("adminProductCount");
        if (c) c.textContent = adminItems.length + " Products";
        adminPaint(list, search && search.value);
    }

    document.addEventListener("click", function (e) {
        const a = e.target.closest && e.target.closest('a[href="#adminProducts"]');
        if (a) setTimeout(adminLoad, 50);
    });
    window.addEventListener("hashchange", function () { if (location.hash === "#adminProducts") adminLoad(); });

    window.OqProducts = { manage: manage, renderFor: renderFor, loadFeed: loadFeed, adminLoad: adminLoad };

})();


/* =====================================================
   SUPER ADMIN: PLATFORM HEALTH, SETTINGS, MAINTENANCE
   - Overview numbers and sign-up chart (admins)
   - Platform Settings page: maintenance mode, pause
     registrations (super admin)
   - Menu shortcuts to the Admin tools screens
   Needs oqavira-super-admin.sql.
===================================================== */
(function () {

    function mk(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined && text !== null) n.textContent = text;
        return n;
    }
    function toast(t) { if (window.OqTools && OqTools.toast) OqTools.toast(t); }
    function num(v) { return (v === null || v === undefined) ? "—" : Number(v).toLocaleString("en-NG"); }
    function missing(e) { return !!e && /PGRST202|42883|Could not find|does not exist/i.test(String(e.code || "") + " " + String(e.message || "")); }

    /* ---------- menu shortcuts into Admin tools ---------- */
    document.addEventListener("click", function (e) {
        const b = e.target.closest && e.target.closest("[data-admin-tool]");
        if (!b) return;
        e.preventDefault();
        if (window.OqAdminTools) window.OqAdminTools.open(b.getAttribute("data-admin-tool"));
        const side = document.querySelector("#adminDashboard .admin-sidebar");
        const menu = document.getElementById("adminMobileMenuBtn");
        if (side && menu && side.classList.contains("is-open")) menu.click();
    });

    /* ---------- overview numbers ---------- */
    let statsAt = 0;
    let statsBusy = false;

    function kpi(label, value, sub, tone) {
        const c = mk("div", "adm-kpi" + (tone ? " " + tone : ""));
        c.append(mk("span", "adm-kpi-label", label), mk("strong", "adm-kpi-value", value), mk("small", "adm-kpi-sub", sub || ""));
        return c;
    }
    function section(title) {
        const c = mk("div", "adm-card");
        c.appendChild(mk("h3", "", title));
        return c;
    }
    function rowList(rows) {
        const ul = mk("ul", "adm-rows");
        rows.forEach(function (r) {
            const li = mk("li");
            li.append(mk("span", "", r[0]), mk("strong", "", r[1]));
            ul.appendChild(li);
        });
        return ul;
    }

    function chart(days) {
        const box = mk("div", "adm-chart");
        const max = Math.max(1, ...days.map(function (d) { return Number(d.count) || 0; }));
        const bars = mk("div", "adm-bars");
        days.forEach(function (d) {
            const n = Number(d.count) || 0;
            const bar = mk("div", "adm-bar");
            bar.style.height = Math.max(n ? 6 : 2, Math.round((n / max) * 100)) + "%";
            if (!n) bar.classList.add("zero");
            bar.title = new Date(d.day + "T00:00:00").toLocaleDateString("en-NG", { day: "numeric", month: "short" }) + ": " + n + " new";
            bars.appendChild(bar);
        });
        const axis = mk("div", "adm-axis");
        const first = days[0], last = days[days.length - 1];
        const fmt = function (d) { return d ? new Date(d.day + "T00:00:00").toLocaleDateString("en-NG", { day: "numeric", month: "short" }) : ""; };
        axis.append(mk("span", "", fmt(first)), mk("span", "", "Busiest day: " + max), mk("span", "", fmt(last)));
        box.append(bars, axis);
        return box;
    }

    function paintStats(body, s) {
        body.replaceChildren();
        const u = s.users || {}, l = s.listings || {}, a = s.activity || {}, sf = s.safety || {};
        const pct = (u.total && u.active_week !== null) ? Math.round((u.active_week / u.total) * 100) : null;

        const grid = mk("div", "adm-kpis");
        grid.append(
            kpi("People on OQAVIRA", num(u.total), num(u.today) + " joined today"),
            kpi("New this week", num(u.week), num(u.month) + " in 30 days", "gold"),
            kpi("Active this week", num(u.active_week), pct === null ? "" : pct + "% of everyone"),
            kpi("Active today", num(u.active_day), num(u.active_month) + " in 30 days"),
            kpi("Messages this week", num(a.messages_week), num(a.messages_total) + " in total"),
            kpi("Posts this week", num(a.posts_week), num(a.posts_total) + " in total")
        );
        body.appendChild(grid);

        const more = mk("details", "adm-more");
        more.open = !(window.matchMedia && window.matchMedia("(max-width: 768px)").matches);
        more.appendChild(mk("summary", "", "Sign-ups chart, roles, marketplace and safety"));
        body.appendChild(more);

        const wide = section("New sign-ups, last 30 days");
        const days = Array.isArray(s.signups) ? s.signups : [];
        const total30 = days.reduce(function (t, d) { return t + (Number(d.count) || 0); }, 0);
        wide.appendChild(mk("p", "adm-card-note", total30 + " new " + (total30 === 1 ? "person" : "people") + " joined in this period."));
        wide.appendChild(chart(days));
        more.appendChild(wide);

        const cols = mk("div", "adm-cols");

        const roles = section("Who is on OQAVIRA");
        const rs = Array.isArray(s.roles) ? s.roles : [];
        if (!rs.length) roles.appendChild(mk("p", "adm-card-note", "No role data yet."));
        else {
            const top = Math.max(1, ...rs.map(function (r) { return Number(r.count) || 0; }));
            rs.forEach(function (r) {
                const line = mk("div", "adm-hbar");
                const label = String(r.role || "").replace(/_/g, " ");
                line.append(mk("span", "adm-hbar-label", label.charAt(0).toUpperCase() + label.slice(1)), (function () {
                    const track = mk("div", "adm-hbar-track"); const fill = mk("div", "adm-hbar-fill");
                    fill.style.width = Math.max(3, Math.round((Number(r.count) / top) * 100)) + "%"; track.appendChild(fill); return track;
                })(), mk("strong", "", num(r.count)));
                roles.appendChild(line);
            });
        }
        cols.appendChild(roles);

        const market = section("Marketplace");
        market.appendChild(rowList([
            ["Services live", num(l.services_live) + (l.services_pending ? "  (" + l.services_pending + " waiting)" : "")],
            ["Jobs live", num(l.jobs_live) + (l.jobs_pending ? "  (" + l.jobs_pending + " waiting)" : "")],
            ["Businesses live", num(l.businesses_live) + (l.businesses_pending ? "  (" + l.businesses_pending + " waiting)" : "")],
            ["Products posted", num(l.products)],
            ["Job applications", num(a.applications)],
            ["Service requests", num(a.requests)]
        ]));
        cols.appendChild(market);

        const safe = section("Safety");
        safe.appendChild(rowList([
            ["Open reports", num(sf.reports_open)],
            ["Flagged by banned words", num(sf.flagged_open)],
            ["Suspended accounts", num(u.suspended)]
        ]));
        cols.appendChild(safe);

        more.appendChild(cols);
    }

    async function loadStats(force) {
        const body = document.getElementById("adminAnalyticsBody");
        const stamp = document.getElementById("adminAnalyticsUpdated");
        if (!body || statsBusy) return;
        if (!force && Date.now() - statsAt < 120000) return;
        statsBusy = true;
        try {
            const r = await supabaseClient.rpc("admin_platform_stats");
            if (r.error) {
                body.replaceChildren(mk("p", "adm-card-note", missing(r.error)
                    ? "Run oqavira-super-admin.sql in Supabase once to switch these numbers on."
                    : "Could not load the numbers: " + String(r.error.message || "").replace(/^OQAVIRA:\s*/, "")));
                if (stamp) stamp.textContent = "";
                return;
            }
            paintStats(body, r.data || {});
            statsAt = Date.now();
            if (stamp) stamp.textContent = "Updated " + new Date().toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
        } catch (e) {
            body.replaceChildren(mk("p", "adm-card-note", "Could not load the numbers right now."));
        } finally { statsBusy = false; }
    }

    const refresh = document.getElementById("adminAnalyticsRefresh");
    if (refresh) refresh.addEventListener("click", function () { loadStats(true); });

    /* ---------- platform settings page (super admin) ---------- */
    let settingsPainted = false;
    let current = { maintenance: { enabled: false, message: "" }, registrations: { open: true, message: "" } };

    function toggleRow(title, help, checked, onLabel) {
        const row = mk("div", "adm-set-row");
        const text = mk("div", "adm-set-text");
        text.append(mk("strong", "", title), mk("p", "", help));
        const sw = mk("label", "adm-switch");
        const input = mk("input"); input.type = "checkbox"; input.checked = checked;
        const knob = mk("span", "adm-knob");
        sw.append(input, knob);
        const state = mk("span", "adm-set-state", onLabel(checked));
        input.addEventListener("change", function () { state.textContent = onLabel(input.checked); });
        const right = mk("div", "adm-set-right"); right.append(sw, state);
        row.append(text, right);
        return { row: row, input: input };
    }

    async function paintSettings(force) {
        const body = document.getElementById("adminSettingsBody");
        if (!body || (settingsPainted && !force)) return;
        const r = await supabaseClient.rpc("get_platform_status");
        if (r.error) {
            body.replaceChildren(mk("p", "adm-card-note", missing(r.error) ? "Run oqavira-super-admin.sql in Supabase once to switch this page on." : "Could not load the settings."));
            return;
        }
        settingsPainted = true;
        current = r.data || current;
        body.replaceChildren();

        // maintenance
        const m = toggleRow("Maintenance mode", "Shows a \"back soon\" page to everyone except OQAVIRA staff. Use it while you update the site.",
            !!(current.maintenance && current.maintenance.enabled), function (on) { return on ? "ON" : "Off"; });
        const mMsg = mk("textarea", "adm-set-msg"); mMsg.rows = 2; mMsg.maxLength = 300;
        mMsg.placeholder = "Message people will see (optional)"; mMsg.value = (current.maintenance && current.maintenance.message) || "";
        const mSave = mk("button", "btn btn-gold", "Save maintenance setting"); mSave.type = "button";
        mSave.addEventListener("click", async function () {
            if (m.input.checked && !confirm("Turn maintenance mode ON? Everyone except staff will see a \"back soon\" page.")) return;
            mSave.disabled = true;
            const x = await supabaseClient.rpc("admin_set_platform_setting", { p_key: "maintenance", p_value: { enabled: m.input.checked, message: mMsg.value.trim() } });
            mSave.disabled = false;
            if (x.error) { toast(String(x.error.message || "Could not save.").replace(/^OQAVIRA:\s*/, "")); return; }
            toast("Saved ✅");
            if (typeof loadAdminAudit === "function") { try { loadAdminAudit(); } catch (er) { /* fine */ } }
            checkStatus();
        });
        const mBox = mk("div", "adm-set-card"); mBox.append(m.row, mMsg, mSave);

        // registrations
        const g = toggleRow("New sign-ups", "Switch off to stop new people creating accounts. People who already have an account are not affected.",
            !(current.registrations && current.registrations.open === false), function (on) { return on ? "Open" : "PAUSED"; });
        const gMsg = mk("textarea", "adm-set-msg"); gMsg.rows = 2; gMsg.maxLength = 300;
        gMsg.placeholder = "Message shown on the sign-up form while paused (optional)"; gMsg.value = (current.registrations && current.registrations.message) || "";
        const gSave = mk("button", "btn btn-gold", "Save sign-up setting"); gSave.type = "button";
        gSave.addEventListener("click", async function () {
            gSave.disabled = true;
            const x = await supabaseClient.rpc("admin_set_platform_setting", { p_key: "registrations", p_value: { open: g.input.checked, message: gMsg.value.trim() } });
            gSave.disabled = false;
            if (x.error) { toast(String(x.error.message || "Could not save.").replace(/^OQAVIRA:\s*/, "")); return; }
            toast("Saved ✅");
            if (typeof loadAdminAudit === "function") { try { loadAdminAudit(); } catch (er) { /* fine */ } }
            checkStatus();
        });
        const gBox = mk("div", "adm-set-card"); gBox.append(g.row, gMsg, gSave);

        const tfCard = (window.OqTwoFactor && window.OqTwoFactor.settingsCard) ? window.OqTwoFactor.settingsCard(current.admin_2fa, function () { settingsPainted = false; paintSettings(true); }) : null;
        body.append(...[mBox, gBox, tfCard].filter(Boolean), mk("p", "adm-card-note",
            "These switches are enforced in the OQAVIRA app. They are a convenience, not a security lock: someone using the Supabase sign-up address directly is not stopped."));
    }

    /* ---------- maintenance page and paused sign-ups (everyone) ---------- */
    let overlay = null;
    let staffPass = false;      // staff tapped "Staff sign in"
    let staffBar = null;

    function dropOverlay() { if (overlay) { overlay.remove(); overlay = null; document.body.classList.remove("oq-maint-lock"); } }
    function dropBar() { if (staffBar) { staffBar.remove(); staffBar = null; } }

    async function checkStatus() {
        let st = null;
        try { const r = await supabaseClient.rpc("get_platform_status"); if (!r.error) st = r.data; } catch (e) { /* not installed */ }
        if (!st) return;
        current = st;
        applyRegistrations();

        const on = !!(st.maintenance && st.maintenance.enabled);
        if (!on) { dropOverlay(); dropBar(); staffPass = false; return; }

        let signedIn = false, staff = false;
        try {
            const s = await supabaseClient.auth.getSession();
            signedIn = !!(s.data && s.data.session);
            if (signedIn && window.oqStaffRole) staff = !!(await window.oqStaffRole());
        } catch (e) { /* treat as signed out */ }

        if (signedIn && staff) {
            dropOverlay();
            if (!staffBar) {
                staffBar = mk("div", "oq-maint-bar", "🛠 Maintenance mode is ON. Everyone except staff sees a \"back soon\" page.");
                document.body.insertBefore(staffBar, document.body.firstChild);
            }
            return;
        }
        dropBar();
        if (!signedIn && staffPass) { dropOverlay(); return; }

        if (!overlay) {
            overlay = mk("div", "oq-maint");
            const card = mk("div", "oq-maint-card");
            card.append(mk("div", "oq-maint-icon", "🛠"), mk("h2", "", "We'll be right back"),
                mk("p", "", (st.maintenance && st.maintenance.message) || "OQAVIRA is being updated. Please check again in a little while."));
            if (signedIn) {
                const out = mk("button", "btn btn-outline", "Sign out"); out.type = "button";
                out.addEventListener("click", async function () { try { await supabaseClient.auth.signOut(); } catch (e) { /* fine */ } location.reload(); });
                card.appendChild(out);
            } else {
                const staffBtn = mk("button", "oq-maint-staff", "Staff sign in"); staffBtn.type = "button";
                staffBtn.addEventListener("click", function () { staffPass = true; dropOverlay(); });
                card.appendChild(staffBtn);
            }
            overlay.appendChild(card);
            document.body.appendChild(overlay);
            document.body.classList.add("oq-maint-lock");
        }
    }

    function applyRegistrations() {
        const open = !(current.registrations && current.registrations.open === false);
        const card = document.getElementById("registerCard");
        if (!card) return;
        let note = card.querySelector(".oq-reg-paused");
        if (open) { if (note) note.remove(); return; }
        if (!note) {
            note = mk("div", "oq-reg-paused");
            const head = card.querySelector(".auth-heading");
            if (head) head.after(note); else card.prepend(note);
        }
        note.textContent = (current.registrations && current.registrations.message) || "New sign-ups are paused for now. Please check again soon.";
    }

    // stop a paused sign-up before the normal handler runs
    const regForm = document.getElementById("registerForm");
    if (regForm) regForm.addEventListener("submit", function (e) {
        if (current.registrations && current.registrations.open === false) {
            e.preventDefault(); e.stopImmediatePropagation();
            applyRegistrations();
            toast("New sign-ups are paused for now.");
        }
    }, true);

    /* ---------- weekly traction snapshot (Overview) ---------- */
    let tractionAt = 0, tractionBusy = false, tractionData = null;
    const TR_ROWS = [
        ["signups", "New sign-ups"], ["requests", "Service requests"], ["applications", "Job applications"],
        ["messages", "Messages"], ["posts", "Community posts"],
        ["services", "New services listed"], ["jobs", "New jobs listed"], ["businesses", "New businesses"]
    ];

    function ensureTractionSection() {
        let sec = document.getElementById("adminTraction");
        if (sec) return sec;
        const after = document.getElementById("adminAnalytics");
        if (!after) return null;
        sec = mk("section", "adm-analytics adm-traction");
        sec.id = "adminTraction";
        const head = mk("div", "adm-analytics-head");
        const left = mk("div");
        left.append(mk("h2", "", "📈 Weekly traction"), mk("p", "", "Growth over the last 8 weeks. This is what investors and partners ask to see."));
        const copy = mk("button", "btn btn-outline", "Copy summary"); copy.type = "button"; copy.id = "adminTractionCopy";
        head.append(left, copy);
        sec.append(head, mk("div", "adm-traction-body", "Loading..."));
        after.after(sec);
        copy.addEventListener("click", copySummary);
        return sec;
    }

    function weekLabel(iso) { const d = new Date(iso + "T00:00:00"); return d.toLocaleDateString("en-NG", { day: "numeric", month: "short" }); }

    function summaryText(d) {
        const n = d.now || {}, w = d.weeks || [], S = d.series || {};
        const last = function (k) { const a = S[k]; return Array.isArray(a) ? a[a.length - 1] : null; };
        const prev = function (k) { const a = S[k]; return Array.isArray(a) && a.length > 1 ? a[a.length - 2] : null; };
        const ret = d.retention || {};
        const pct = ret.cohort ? Math.round(100 * (ret.returned || 0) / ret.cohort) : null;
        const lines = ["OQAVIRA traction (week of " + (w.length ? weekLabel(w[w.length - 1]) : "-") + ")"];
        lines.push("Total users: " + (n.users_total == null ? "-" : n.users_total));
        lines.push("Active in last 7 days: " + (n.active_week == null ? "-" : n.active_week) + " | last 30 days: " + (n.active_month == null ? "-" : n.active_month));
        lines.push("Came back after sign-up (people who joined 8-35 days ago): " + (pct == null ? "not enough data yet" : pct + "% of " + ret.cohort));
        lines.push("Live: " + (n.services_live == null ? "-" : n.services_live) + " services, " + (n.jobs_live == null ? "-" : n.jobs_live) + " jobs, " + (n.businesses_live == null ? "-" : n.businesses_live) + " businesses");
        TR_ROWS.slice(0, 5).forEach(function (r) {
            lines.push(r[1] + " this week: " + (last(r[0]) == null ? "-" : last(r[0])) + " (last week " + (prev(r[0]) == null ? "-" : prev(r[0])) + ")");
        });
        if (d.referrals) lines.push("Invites: " + d.referrals.total + " people joined from friends' links (" + d.referrals.week + " this week)");
        return lines.join("\n");
    }

    async function copySummary() {
        if (!tractionData) return;
        const t = summaryText(tractionData);
        try { await navigator.clipboard.writeText(t); toast("Summary copied. Paste it in WhatsApp or your notes."); }
        catch (e) { window.prompt("Copy this summary:", t); }
    }

    function paintTraction(body, d) {
        body.replaceChildren();
        const n = d.now || {}, S = d.series || {}, weeks = d.weeks || [];
        const ret = d.retention || {};
        const pct = ret.cohort ? Math.round(100 * (ret.returned || 0) / ret.cohort) : null;

        const tiles = mk("div", "adm-trk-tiles");
        [["Total users", n.users_total], ["Active, 7 days", n.active_week], ["Active, 30 days", n.active_month],
         ["Came back", pct == null ? null : pct + "%"]].forEach(function (t) {
            const c = mk("div", "adm-trk-tile");
            c.append(mk("strong", "", t[1] == null ? "-" : (typeof t[1] === "number" ? t[1].toLocaleString("en-NG") : t[1])), mk("span", "", t[0]));
            tiles.appendChild(c);
        });
        body.appendChild(tiles);
        body.appendChild(mk("p", "adm-card-note", "\"Came back\" is the share of people who joined 8-35 days ago and signed in again at least a day after joining. It is the number investors care about most."));

        TR_ROWS.forEach(function (r) {
            const arr = S[r[0]];
            if (!Array.isArray(arr)) return;
            const max = Math.max.apply(null, arr.concat([1]));
            const row = mk("div", "adm-trk-row");
            const head = mk("div", "adm-trk-head");
            const cur = arr[arr.length - 1] || 0, old = arr.length > 1 ? arr[arr.length - 2] : 0;
            const diff = cur - old;
            head.append(mk("span", "", r[1]), mk("strong", "", String(cur) + (arr.length > 1 ? (diff > 0 ? "  ▲" + diff : diff < 0 ? "  ▼" + Math.abs(diff) : "  –") : "")));
            const bars = mk("div", "adm-trk-bars");
            arr.forEach(function (v, i) {
                const b = mk("div", "adm-trk-bar" + (i === arr.length - 1 ? " now" : ""));
                b.style.height = Math.max(4, Math.round(100 * v / max)) + "%";
                b.title = (weeks[i] ? weekLabel(weeks[i]) + ": " : "") + v;
                bars.appendChild(b);
            });
            row.append(head, bars);
            body.appendChild(row);
        });
        body.appendChild(mk("p", "adm-card-note", "Each bar is one week, oldest on the left. The gold bar is this week so far."));
    }

    async function loadTraction(force) {
        const sec = ensureTractionSection();
        if (!sec || tractionBusy) return;
        if (!force && Date.now() - tractionAt < 300000) return;
        const body = sec.querySelector(".adm-traction-body");
        tractionBusy = true;
        try {
            const r = await supabaseClient.rpc("admin_traction_snapshot");
            if (r.error) {
                body.replaceChildren(mk("p", "adm-card-note", missing(r.error)
                    ? "Run oqavira-traction.sql in Supabase once to switch this on."
                    : "Could not load the weekly numbers: " + String(r.error.message || "").replace(/^OQAVIRA:\s*/, "")));
                return;
            }
            tractionData = r.data || {};
            paintTraction(body, tractionData);
            try {
                const ref = await supabaseClient.rpc("admin_referral_summary");
                if (!ref.error && ref.data) {
                    tractionData.referrals = ref.data;
                    const box = mk("div", "adm-trk-row");
                    const head = mk("div", "adm-trk-head");
                    head.append(mk("span", "", "👋 Invites (joined from a friend's link)"), mk("strong", "", ref.data.total + " total, " + ref.data.week + " this week"));
                    box.appendChild(head);
                    (ref.data.top || []).slice(0, 5).forEach(function (t, i) {
                        box.appendChild(mk("p", "adm-card-note", (i + 1) + ". " + t.name + " - " + t.joined));
                    });
                    body.appendChild(box);
                }
            } catch (er) { /* invites file not installed yet */ }
            tractionAt = Date.now();
        } catch (e) {
            body.replaceChildren(mk("p", "adm-card-note", "Could not load the weekly numbers right now."));
        } finally { tractionBusy = false; }
    }

    /* ---------- timers ---------- */
    function visible(id) {
        const n = document.getElementById(id);
        return !!n && !n.classList.contains("hidden") && !n.hidden && n.offsetParent !== null;
    }
    setInterval(function () {
        if (visible("adminAnalytics")) loadStats(false);
        if (visible("adminAnalytics")) loadTraction(false);
        if (visible("adminSettingsPanel")) paintSettings(false);
        else settingsPainted = false;
    }, 1500);

    supabaseClient.auth.onAuthStateChange(function () { setTimeout(checkStatus, 400); });
    setTimeout(checkStatus, 1200);
    setInterval(checkStatus, 120000);

    window.OqSuperAdmin = { refreshStats: function () { loadTraction(true); return loadStats(true); }, checkStatus: checkStatus };

})();


/* =====================================================
   SUPPORT INBOX
   Users: Help Centre > Contact Support (send, read replies)
   Staff: Admin Centre > Support (reply, close, reopen)
   Needs oqavira-support.sql.
===================================================== */
(function () {

    const SUPPORT_EMAIL = "support@oqavira.com.ng";
    const TOPICS = [
        ["account", "Account or login"], ["messages", "Messages and chats"], ["services", "Services"],
        ["jobs", "Jobs"], ["business", "Business or products"], ["payments", "Payments"],
        ["safety", "Report a person or scam"], ["bug", "Something is not working"], ["other", "Something else"]
    ];
    const STATUS = { open: "Waiting for us", answered: "We replied", closed: "Solved" };

    function mk(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined && text !== null) n.textContent = text;
        return n;
    }
    function btn(label, cls, fn) { const b = mk("button", cls, label); b.type = "button"; if (fn) b.addEventListener("click", fn); return b; }
    function toast(t) { if (window.OqTools && OqTools.toast) OqTools.toast(t); else alert(t); }
    function clean(e) { return String((e && e.message) || "Something went wrong. Please try again.").replace(/^OQAVIRA:\s*/, ""); }
    function missing(e) { return !!e && /PGRST202|42883|Could not find the function|does not exist/i.test(String(e.code || "") + " " + String(e.message || "")); }
    function ago(iso) {
        const s = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
        if (s < 60) return "just now";
        if (s < 3600) return Math.round(s / 60) + " min ago";
        if (s < 86400) return Math.round(s / 3600) + " h ago";
        return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
    }
    function topicName(k) { const t = TOPICS.find(function (x) { return x[0] === k; }); return t ? t[1] : "Something else"; }

    let overlay = null;
    function sheet(title) {
        close();
        overlay = mk("div", "oq-prod-overlay");
        const box = mk("div", "oq-prod-sheet");
        const head = mk("div", "oq-prod-sheet-head");
        const x = btn("✕", "oq-prod-x", close); x.setAttribute("aria-label", "Close");
        head.append(mk("h3", "", title), x);
        const body = mk("div", "oq-prod-sheet-body");
        box.append(head, body); overlay.appendChild(box);
        overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
        document.body.appendChild(overlay);
        document.body.classList.add("oq-prod-lock");
        return { body: body, title: head.firstChild };
    }
    function close() {
        if (!overlay) return;
        overlay.remove(); overlay = null;
        document.body.classList.remove("oq-prod-lock");
    }

    function bubbles(list, mineIsStaff) {
        const box = mk("div", "oq-sup-thread");
        list.forEach(function (m) {
            const mine = !!m.is_staff === mineIsStaff;
            const b = mk("div", "oq-sup-bubble " + (mine ? "mine" : "theirs"));
            b.append(mk("div", "oq-sup-who", m.is_staff ? "OQAVIRA Support" : (mineIsStaff ? "The user" : "You")), mk("p", "", m.body), mk("small", "", ago(m.created_at)));
            box.appendChild(b);
        });
        return box;
    }

    function replyBox(onSend, placeholder) {
        const wrap = mk("div", "oq-sup-reply");
        const ta = mk("textarea"); ta.rows = 3; ta.maxLength = 2000; ta.placeholder = placeholder;
        const send = btn("Send", "btn btn-gold", async function () {
            const text = ta.value.trim();
            if (!text) return;
            send.disabled = true;
            try { await onSend(text); ta.value = ""; } catch (e) { toast(clean(e)); }
            send.disabled = false;
        });
        wrap.append(ta, send);
        return wrap;
    }

    /* ---------- user side ---------- */
    async function user() {
        const r = await supabaseClient.auth.getUser();
        return r.data && r.data.user ? r.data.user : null;
    }

    function fallback(body) {
        body.append(
            mk("p", "oq-prod-help", "Our in-app support is not switched on yet. You can email us instead."),
            btn("✉️ Email support", "btn btn-gold btn-full", function () {
                window.location.href = "mailto:" + SUPPORT_EMAIL + "?subject=" + encodeURIComponent("OQAVIRA Customer Support Request");
            })
        );
    }

    async function open() {
        const s = sheet("🎧 Contact support");
        if (!(await user())) {
            s.body.append(mk("p", "oq-prod-help", "Please log in first so we can reply to you."),
                btn("✉️ Or email us", "btn btn-outline btn-full", function () { window.location.href = "mailto:" + SUPPORT_EMAIL; }));
            return;
        }
        showHome(s);
    }

    async function showHome(s) {
        s.title.textContent = "🎧 Contact support";
        s.body.replaceChildren();

        const form = mk("form", "oq-prod-form");
        const topic = mk("select");
        TOPICS.forEach(function (t) { const o = mk("option", "", t[1]); o.value = t[0]; topic.appendChild(o); });
        const subject = mk("input"); subject.type = "text"; subject.maxLength = 100; subject.required = true; subject.placeholder = "A short title, e.g. I cannot upload a photo";
        const text = mk("textarea"); text.rows = 5; text.maxLength = 2000; text.required = true; text.placeholder = "Tell us what happened. The more detail, the faster we can help.";
        const msg = mk("p", "oq-prod-msg");
        const send = mk("button", "btn btn-gold btn-full", "Send to support"); send.type = "submit";
        function field(label, el) { const w = mk("label", "oq-prod-field"); w.append(mk("span", "", label), el); return w; }
        form.append(field("What is it about?", topic), field("Title", subject), field("Your message", text), msg, send);
        form.addEventListener("submit", async function (e) {
            e.preventDefault();
            send.disabled = true; msg.className = "oq-prod-msg"; msg.textContent = "Sending...";
            const r = await supabaseClient.rpc("support_create", { p_topic: topic.value, p_subject: subject.value.trim(), p_body: text.value.trim() });
            send.disabled = false;
            if (r.error) {
                if (missing(r.error)) { s.body.replaceChildren(); fallback(s.body); return; }
                msg.textContent = clean(r.error); msg.classList.add("oq-prod-bad"); return;
            }
            toast("Sent ✅ We will reply here.");
            showThread(s, r.data);
        });
        s.body.appendChild(form);

        const mineHead = mk("h4", "oq-sup-head", "Your requests");
        const list = mk("div", "oq-sup-list", "");
        s.body.append(mineHead, list);
        const r = await supabaseClient.rpc("support_my_tickets");
        if (r.error) { if (missing(r.error)) { s.body.replaceChildren(); fallback(s.body); } return; }
        if (!r.data.length) { list.appendChild(mk("p", "oq-prod-none", "You have not sent any requests yet.")); return; }
        r.data.forEach(function (t) {
            const row = mk("button", "oq-sup-row"); row.type = "button";
            const top = mk("div", "oq-sup-row-top");
            top.append(mk("strong", "", t.subject), mk("span", "oq-sup-chip " + t.status, STATUS[t.status] || t.status));
            row.append(top, mk("small", "", topicName(t.topic) + " · " + ago(t.last_message_at)), mk("p", "", t.snippet || ""));
            if (t.user_unread) row.classList.add("unread");
            row.addEventListener("click", function () { showThread(s, t.id); });
            list.appendChild(row);
        });
    }

    async function showThread(s, id) {
        s.body.replaceChildren(mk("p", "", "Loading..."));
        const r = await supabaseClient.rpc("support_thread", { p_ticket: id });
        if (r.error) { s.body.replaceChildren(mk("p", "oq-prod-bad", clean(r.error))); return; }
        const rows = r.data || [];
        s.title.textContent = rows[0] ? rows[0].subject : "Support";
        s.body.replaceChildren();
        s.body.appendChild(btn("← All requests", "btn btn-outline", function () { showHome(s); }));
        if (rows[0]) s.body.appendChild(mk("span", "oq-sup-chip " + rows[0].status, STATUS[rows[0].status] || rows[0].status));
        s.body.appendChild(bubbles(rows, false));
        s.body.appendChild(replyBox(async function (t) {
            const x = await supabaseClient.rpc("support_user_reply", { p_ticket: id, p_body: t });
            if (x.error) throw x.error;
            showThread(s, id);
        }, rows[0] && rows[0].status === "closed" ? "This is marked solved. Write here to reopen it." : "Write a reply..."));
    }

    /* ---------- staff side ---------- */
    let filter = "open";
    let busy = false;

    async function adminLoad() {
        const list = document.getElementById("adminSupportList");
        if (!list || busy) return;
        busy = true;
        try {
            const r = await supabaseClient.rpc("admin_support_list", { p_status: filter });
            list.replaceChildren();
            if (r.error) { list.appendChild(mk("p", "oq-prod-bad", missing(r.error) ? "Run oqavira-support.sql in Supabase once to switch support on." : clean(r.error))); return; }
            const c = document.getElementById("adminSupportCount"); if (c) c.textContent = r.data.length + (filter === "all" ? " Requests" : " " + (STATUS[filter] ? filter : ""));
            if (!r.data.length) { list.appendChild(mk("p", "oq-prod-none", "Nothing here. 🎉")); return; }
            r.data.forEach(function (t) {
                const row = mk("button", "oq-sup-row" + (t.staff_unread ? " unread" : "")); row.type = "button";
                const top = mk("div", "oq-sup-row-top");
                top.append(mk("strong", "", t.subject), mk("span", "oq-sup-chip " + t.status, STATUS[t.status] || t.status));
                row.append(top,
                    mk("small", "", (t.user_name || "Member") + (t.username ? " (@" + t.username + ")" : "") + " · " + topicName(t.topic) + " · " + ago(t.last_message_at)),
                    mk("p", "", t.snippet || ""));
                row.addEventListener("click", function () { adminThread(t.id); });
                list.appendChild(row);
            });
        } finally { busy = false; }
    }

    async function adminThread(id) {
        const s = sheet("Support request");
        s.body.appendChild(mk("p", "", "Loading..."));
        const r = await supabaseClient.rpc("admin_support_thread", { p_ticket: id });
        if (r.error) { s.body.replaceChildren(mk("p", "oq-prod-bad", clean(r.error))); return; }
        const rows = r.data || [];
        const h = rows[0] || {};
        s.title.textContent = h.subject || "Support request";
        s.body.replaceChildren();
        const meta = mk("div", "oq-sup-meta");
        meta.append(mk("strong", "", (h.user_name || "Member") + (h.username ? " (@" + h.username + ")" : "")),
            mk("span", "", topicName(h.topic)), mk("span", "oq-sup-chip " + h.status, STATUS[h.status] || h.status));
        s.body.appendChild(meta);
        s.body.appendChild(bubbles(rows, true));
        s.body.appendChild(replyBox(async function (t) {
            const x = await supabaseClient.rpc("admin_support_reply", { p_ticket: id, p_body: t });
            if (x.error) throw x.error;
            toast("Reply sent ✅");
            await adminLoad(); refreshCount();
            adminThread(id);
        }, "Write your reply. The user gets a notification."));
        const closed = h.status === "closed";
        s.body.appendChild(btn(closed ? "Reopen request" : "✓ Mark as solved", "btn btn-outline btn-full", async function () {
            const x = await supabaseClient.rpc("admin_support_set_status", { p_ticket: id, p_status: closed ? "open" : "closed" });
            if (x.error) { toast(clean(x.error)); return; }
            close(); adminLoad(); refreshCount();
        }));
    }

    async function refreshCount() {
        const el = document.getElementById("adminSupportNavCount");
        if (!el) return;
        try {
            const r = await supabaseClient.rpc("admin_support_counts");
            const n = r.error || !r.data ? 0 : Number(r.data.waiting) || 0;
            el.textContent = String(n); el.classList.toggle("hidden", n === 0);
        } catch (e) { /* not installed or not staff */ }
    }

    document.addEventListener("click", function (e) {
        const chip = e.target.closest && e.target.closest("[data-support-filter]");
        if (chip) {
            filter = chip.getAttribute("data-support-filter");
            document.querySelectorAll("[data-support-filter]").forEach(function (c) { c.classList.toggle("active", c === chip); });
            adminLoad();
            return;
        }
        const a = e.target.closest && e.target.closest('a[href="#adminSupport"]');
        if (a) setTimeout(adminLoad, 50);
    });
    window.addEventListener("hashchange", function () { if (location.hash === "#adminSupport") adminLoad(); });

    // keep the menu badge fresh while an admin is looking at the Admin Centre
    setInterval(function () {
        const d = document.getElementById("adminDashboard");
        if (d && !d.classList.contains("hidden") && d.offsetParent !== null) refreshCount();
    }, 30000);
    document.addEventListener("click", function (e) {
        if (e.target.closest && e.target.closest("#openAdminDashboard")) setTimeout(refreshCount, 800);
    });

    window.OqSupport = { open: open, ready: true, adminLoad: adminLoad };

})();


/* =====================================================
   TWO-STEP SIGN-IN (2FA)  - OqTwoFactor
   What it is: after your password, the app asks for a
   6-digit code from an authenticator app (Google
   Authenticator, Microsoft Authenticator, Authy...).
   - My Profile -> "Two-step sign-in": turn it on / off
   - Login: if it is on for the account, the code is asked
   - Platform Settings: a super admin can REQUIRE it for
     all admins (off by default)
   Uses Supabase's built-in MFA. Needs oqavira-2fa.sql
   for the "require for admins" switch only.
===================================================== */
(function () {
    "use strict";

    const sb = supabaseClient;
    function mk(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }
    function toast(m) {
        if (window.OqTools && window.OqTools.toast) window.OqTools.toast(m); else alert(m);
    }
    function clean(e) {
        return String((e && e.message) || e || "Something went wrong.").replace(/^OQAVIRA:\s*/, "");
    }
    function friendly(e) {
        const m = clean(e);
        if (/disabled|not enabled|not allowed/i.test(m) && /mfa|totp|enroll/i.test(m)) {
            return "Two-step sign-in is not switched on in the OQAVIRA Supabase project yet. In Supabase open Authentication, find Multi-Factor (or Sign In / Providers), and switch TOTP on.";
        }
        return m;
    }

    let platform = { required: false };
    let pending = null;      // one code screen at a time
    let overlay = null;

    async function levels() {
        const r = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
        return (r && r.data) || {};
    }
    async function verifiedFactors() {
        const r = await sb.auth.mfa.listFactors();
        return (r && r.data && r.data.totp) || [];
    }
    async function isStaff() {
        try { return !!(window.oqStaffRole && await window.oqStaffRole()); } catch (e) { return false; }
    }
    async function loadPlatform() {
        try {
            const r = await sb.rpc("get_platform_status");
            if (!r.error && r.data && r.data.admin_2fa) platform = r.data.admin_2fa;
        } catch (e) { /* not installed yet: stays off */ }
        return platform;
    }

    function dropOverlay() {
        if (overlay) { overlay.remove(); overlay = null; document.body.classList.remove("oq-2fa-lock"); }
    }
    function newOverlay(title, intro) {
        dropOverlay();
        overlay = mk("div", "oq-2fa-ov");
        const card = mk("div", "oq-2fa-card");
        card.append(mk("div", "oq-2fa-icon", "🔐"), mk("h2", "", title));
        if (intro) card.append(mk("p", "oq-2fa-intro", intro));
        overlay.appendChild(card);
        document.body.appendChild(overlay);
        document.body.classList.add("oq-2fa-lock");
        return card;
    }
    function codeInput() {
        const i = mk("input", "oq-2fa-code");
        i.type = "text"; i.inputMode = "numeric"; i.autocomplete = "one-time-code";
        i.maxLength = 6; i.placeholder = "000000"; i.setAttribute("aria-label", "6-digit code");
        i.addEventListener("input", function () { i.value = i.value.replace(/\D/g, "").slice(0, 6); });
        return i;
    }
    async function checkCode(factorId, code) {
        const c = await sb.auth.mfa.challenge({ factorId: factorId });
        if (c.error) throw c.error;
        const v = await sb.auth.mfa.verify({ factorId: factorId, challengeId: c.data.id, code: code });
        if (v.error) throw v.error;
    }
    async function signOutAndReload() {
        try { await sb.auth.signOut(); } catch (e) { /* fine */ }
        location.reload();
    }

    /* ---------- the login code screen ---------- */
    function askCode(factorId) {
        return new Promise(function (resolve) {
            const card = newOverlay("Enter your code",
                "Open your authenticator app and type the 6-digit code for OQAVIRA. The code changes every 30 seconds.");
            const input = codeInput();
            const msg = mk("p", "oq-2fa-msg");
            const go = mk("button", "btn btn-gold btn-full", "Continue"); go.type = "button";
            const out = mk("button", "oq-2fa-link", "Use a different account"); out.type = "button";
            const lost = mk("p", "oq-2fa-small", "Lost your phone? Ask the OQAVIRA super admin to reset your two-step sign-in.");
            card.append(input, msg, go, out, lost);
            setTimeout(function () { try { input.focus(); } catch (e) { /* fine */ } }, 50);

            async function submit() {
                if (input.value.length !== 6) { msg.textContent = "Type the 6 digits from your app."; return; }
                go.disabled = true; go.textContent = "Checking...";
                try {
                    await checkCode(factorId, input.value);
                    dropOverlay();
                    resolve(true);
                } catch (e) {
                    msg.textContent = "That code did not work. Check the newest code in your app and try again.";
                    input.value = ""; input.focus();
                } finally { go.disabled = false; go.textContent = "Continue"; }
            }
            go.addEventListener("click", submit);
            input.addEventListener("keydown", function (e) { if (e.key === "Enter") submit(); });
            out.addEventListener("click", signOutAndReload);
        });
    }

    /* ---------- turning it on (used in My Profile and for forced set-up) ---------- */
    async function dropUnverified() {
        try {
            const r = await sb.auth.mfa.listFactors();
            const all = (r && r.data && r.data.all) || [];
            for (const f of all) {
                if (f.factor_type === "totp" && f.status !== "verified") {
                    try { await sb.auth.mfa.unenroll({ factorId: f.id }); } catch (e) { /* fine */ }
                }
            }
        } catch (e) { /* fine */ }
    }

    function spaced(secret) { return String(secret || "").replace(/\s+/g, "").replace(/(.{4})/g, "$1 ").trim(); }

    // paints the set-up steps into `host`; calls onDone(true) when it is on, onDone(false) if cancelled
    async function enrolUI(host, onDone) {
        host.replaceChildren(mk("p", "oq-2fa-small", "Getting your set-up code..."));
        await dropUnverified();
        const e = await sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "OQAVIRA " + Date.now() });
        if (e.error) {
            host.replaceChildren(mk("p", "oq-2fa-msg", friendly(e.error)));
            const back = mk("button", "btn btn-outline", "Close"); back.type = "button";
            back.addEventListener("click", function () { onDone(false); });
            host.appendChild(back);
            return;
        }
        const f = e.data;
        const totp = f.totp || {};
        host.replaceChildren();

        const s1 = mk("div", "oq-2fa-step");
        s1.append(mk("strong", "", "1. Get an authenticator app"),
            mk("p", "", "Install Google Authenticator, Microsoft Authenticator or Authy from your phone's app store (skip this if you already have one)."));

        const s2 = mk("div", "oq-2fa-step");
        s2.append(mk("strong", "", "2. Add OQAVIRA to it"));
        if (totp.uri) {
            const open = mk("a", "btn btn-gold btn-full", "Open in my authenticator app");
            open.href = totp.uri;
            s2.append(mk("p", "", "Using this same phone? Tap the button. If nothing opens, use the key below."), open);
        }
        if (totp.qr_code) {
            const qr = mk("div", "oq-2fa-qr");
            const img = mk("img"); img.src = totp.qr_code; img.alt = "QR code for your authenticator app";
            qr.appendChild(img);
            s2.append(mk("p", "", "On a computer or another phone? Scan this code with your authenticator app."), qr);
        }
        const key = mk("div", "oq-2fa-key");
        key.append(mk("span", "", "Your secret key"), mk("code", "", spaced(totp.secret)));
        const copy = mk("button", "oq-2fa-link", "Copy key"); copy.type = "button";
        copy.addEventListener("click", async function () {
            try { await navigator.clipboard.writeText(String(totp.secret || "")); toast("Key copied"); }
            catch (er) { toast("Could not copy. Write the key down instead."); }
        });
        key.appendChild(copy);
        s2.append(mk("p", "", "Or choose \"Enter a setup key\" in your app and type this key (account: OQAVIRA, type: time-based)."), key,
            mk("p", "oq-2fa-warn", "Write this key on paper and keep it safe. If you lose your phone, it is the only way to set up your app again. OQAVIRA cannot recover it for you."));

        const s3 = mk("div", "oq-2fa-step");
        const input = codeInput();
        const msg = mk("p", "oq-2fa-msg");
        const ok = mk("button", "btn btn-gold btn-full", "Confirm and turn on"); ok.type = "button";
        const cancel = mk("button", "oq-2fa-link", "Cancel"); cancel.type = "button";
        s3.append(mk("strong", "", "3. Type the 6-digit code from the app"), input, msg, ok, cancel);

        host.append(s1, s2, s3);

        async function submit() {
            if (input.value.length !== 6) { msg.textContent = "Type the 6 digits shown in your app."; return; }
            ok.disabled = true; ok.textContent = "Checking...";
            try {
                await checkCode(f.id, input.value);
                toast("Two-step sign-in is ON ✅");
                onDone(true);
            } catch (er) {
                msg.textContent = "That code did not work. Check the newest code in your app and try again.";
                input.value = "";
            } finally { ok.disabled = false; ok.textContent = "Confirm and turn on"; }
        }
        ok.addEventListener("click", submit);
        input.addEventListener("keydown", function (ev) { if (ev.key === "Enter") submit(); });
        cancel.addEventListener("click", async function () {
            try { await sb.auth.mfa.unenroll({ factorId: f.id }); } catch (er) { /* fine */ }
            onDone(false);
        });
    }

    // admins must turn it on before they can go on (only when a super admin made it required)
    function forceEnrol() {
        return new Promise(function (resolve) {
            const card = newOverlay("Turn on two-step sign-in",
                "A super admin has made two-step sign-in required for admin accounts. It takes about a minute.");
            card.classList.add("oq-2fa-wide");
            const host = mk("div", "oq-2fa-host");
            const out = mk("button", "oq-2fa-link", "Sign out"); out.type = "button";
            out.addEventListener("click", signOutAndReload);
            card.append(host, out);
            function finished(done) {
                if (done) { dropOverlay(); resolve(true); }
                else enrolUI(host, finished);
            }
            enrolUI(host, finished);
        });
    }

    /* ---------- the gate: runs every time the dashboard opens ---------- */
    async function gate() {
        if (pending) return pending;
        pending = (async function () {
            try {
                let a;
                try { a = await levels(); } catch (e) { return true; }   // 2FA not available: do not lock anyone out
                if (a.currentLevel === "aal1" && a.nextLevel === "aal2") {
                    const f = await verifiedFactors();
                    if (f.length) return await askCode(f[0].id);
                    return true;
                }
                if (a.nextLevel !== "aal2") {
                    await loadPlatform();
                    if (platform.required && await isStaff()) return await forceEnrol();
                }
                return true;
            } catch (e) {
                console.error("2FA gate:", e);
                return true;
            } finally { pending = null; }
        })();
        return pending;
    }

    const prevShow = showDashboard;
    showDashboard = async function (user) {
        if (user && !(await gate())) return;
        return prevShow.apply(this, arguments);
    };

    /* ---------- card in My Profile ---------- */
    async function paintCard(box) {
        const body = box.querySelector(".oq-2fa-body");
        body.replaceChildren(mk("p", "oq-2fa-small", "Checking..."));
        let f = [];
        try { f = await verifiedFactors(); } catch (e) { /* treated as off */ }
        const sig = f.length ? "1" : "0";
        box.dataset.sig = sig;
        body.replaceChildren();

        if (!f.length) {
            body.append(mk("p", "", "Add a second lock to your account. After your password, you type a 6-digit code from an authenticator app on your phone. Even if someone learns your password, they cannot get in."),
                mk("p", "oq-2fa-state off", "Status: OFF"));
            const on = mk("button", "btn btn-gold", "Turn on two-step sign-in"); on.type = "button";
            on.addEventListener("click", function () {
                const host = mk("div", "oq-2fa-host");
                body.replaceChildren(host);
                enrolUI(host, function () { paintCard(box); });
            });
            body.appendChild(on);
            return;
        }
        body.append(mk("p", "oq-2fa-state on", "Status: ON ✅"),
            mk("p", "", "You will be asked for a code from your authenticator app each time you sign in."));
        await loadPlatform();
        let staff = false; try { staff = await isStaff(); } catch (e) { /* fine */ }
        if (platform.required && staff) {
            body.append(mk("p", "oq-2fa-small", "Two-step sign-in is required for admins, so it cannot be turned off right now."));
            return;
        }
        const off = mk("button", "btn btn-outline", "Turn off"); off.type = "button";
        off.addEventListener("click", function () {
            off.remove();
            const input = codeInput();
            const msg = mk("p", "oq-2fa-msg");
            const go = mk("button", "btn btn-gold", "Confirm and turn off"); go.type = "button";
            body.append(mk("p", "oq-2fa-small", "Type a current code from your app to turn it off."), input, msg, go);
            input.focus();
            go.addEventListener("click", async function () {
                if (input.value.length !== 6) { msg.textContent = "Type the 6 digits from your app."; return; }
                go.disabled = true;
                try {
                    await checkCode(f[0].id, input.value);
                    const u = await sb.auth.mfa.unenroll({ factorId: f[0].id });
                    if (u.error) throw u.error;
                    toast("Two-step sign-in is OFF");
                    paintCard(box);
                } catch (er) {
                    msg.textContent = "That did not work. Check the newest code and try again.";
                    go.disabled = false;
                }
            });
        });
        body.appendChild(off);
    }

    function addCard() {
        const panel = document.getElementById("profilePanel");
        if (!panel || panel.classList.contains("hidden")) return;
        const existing = panel.querySelector(".oq-2fa-box");
        if (existing) return;
        const box = mk("div", "oq-privacy-box oq-2fa-box");
        box.append(mk("h3", "", "🔐 Two-step sign-in"), mk("div", "oq-2fa-body"));
        const anchor = panel.querySelector(".oq-push-box") || panel.querySelector(".profile-blocked") || panel.querySelector(".role-management");
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor); else panel.appendChild(box);
        paintCard(box);
    }
    setInterval(addCard, 1500);

    /* ---------- switch in Platform Settings (super admin) ---------- */
    function settingsCard(value, repaint) {
        const required = !!(value && value.required);
        const card = mk("div", "adm-set-card");
        const row = mk("div", "adm-set-row");
        const text = mk("div", "adm-set-text");
        text.append(mk("strong", "", "Require two-step sign-in for admins"),
            mk("p", "", "When ON, admins and moderators must sign in with an authenticator code. Sensitive actions (settings, deleting accounts, platform numbers, support replies) refuse anyone who has not."));
        const sw = mk("label", "adm-switch");
        const input = mk("input"); input.type = "checkbox"; input.checked = required;
        sw.append(input, mk("span", "adm-knob"));
        const state = mk("span", "adm-set-state", required ? "REQUIRED" : "Off");
        input.addEventListener("change", function () { state.textContent = input.checked ? "REQUIRED" : "Off"; });
        const right = mk("div", "adm-set-right"); right.append(sw, state);
        row.append(text, right);

        const mine = mk("p", "adm-card-note", "Checking your own account...");
        (async function () {
            try {
                const f = await verifiedFactors();
                const a = await levels();
                mine.textContent = f.length && a.currentLevel === "aal2"
                    ? "Your account: two-step sign-in is ON and you signed in with your code ✅"
                    : "Your account: two-step sign-in is NOT active yet. Turn it on in My Profile, sign out, sign in with your code, then come back here.";
            } catch (e) { mine.textContent = ""; }
        })();

        const warn = mk("div", "oq-2fa-lockwarn");
        warn.append(mk("strong", "", "Before you turn this ON"));
        const ul = mk("ul");
        ["Your own account has two-step sign-in and you tested signing in with it.",
         "You have a second super admin you can sign in with if something goes wrong.",
         "You wrote down your secret key, and your email and Supabase logins are protected.",
         "Every admin and moderator will be asked to set it up the next time they sign in."].forEach(function (t) { ul.appendChild(mk("li", "", t)); });
        warn.append(ul, mk("p", "adm-card-note", "Emergency off switch: in Supabase open SQL Editor and run:  update public.platform_settings set value = '{\"required\": false}'::jsonb where key = 'admin_2fa';"));

        const save = mk("button", "btn btn-gold", "Save this setting"); save.type = "button";
        save.addEventListener("click", async function () {
            if (input.checked && !confirm("Require two-step sign-in for all admins now? Make sure you have read the checklist.")) return;
            save.disabled = true;
            const x = await sb.rpc("admin_set_platform_setting", { p_key: "admin_2fa", p_value: { required: input.checked } });
            save.disabled = false;
            if (x.error) {
                const m = clean(x.error);
                toast(/Unknown setting|function .* does not exist|schema cache/i.test(m) ? "Run oqavira-2fa.sql in Supabase once to switch this on." : m);
                input.checked = required; state.textContent = required ? "REQUIRED" : "Off";
                return;
            }
            platform = { required: input.checked };
            toast("Saved ✅");
            if (typeof loadAdminAudit === "function") { try { loadAdminAudit(); } catch (er) { /* fine */ } }
            if (typeof repaint === "function") repaint();
        });
        card.append(row, mine, warn, save);
        return card;
    }

    // someone is signed in when a super admin switches it on: ask them as well
    setInterval(async function () {
        const dash = document.getElementById("dashboard");
        if (!dash || dash.classList.contains("hidden")) return;
        await loadPlatform();
        if (platform.required) gate();
    }, 90000);

    window.OqTwoFactor = { settingsCard: settingsCard, gate: gate, refresh: loadPlatform };
})();


/* =====================================================
   INVITE FRIENDS + GET-STARTED CHECKLIST  (OqGrowth)
   - Invite link: every user has a personal link and a ready
     WhatsApp message (My Profile -> Invite friends).
     Needs oqavira-invites.sql to COUNT who joined; sharing works without it.
   - Get-started checklist on the dashboard: photo, phone,
     bio, first service (providers), invite a friend.
===================================================== */
(function () {
    "use strict";

    const sb = supabaseClient;
    function mk(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }
    function toast(m) { if (window.OqTools && window.OqTools.toast) window.OqTools.toast(m); else alert(m); }
    function missing(e) { return !!e && /PGRST202|42883|Could not find the function|does not exist/i.test(String(e.code || "") + " " + String(e.message || "")); }
    function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* fine */ } }
    function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { /* fine */ } }

    async function me() {
        try { const r = await sb.auth.getSession(); return (r.data && r.data.session && r.data.session.user) || null; }
        catch (e) { return null; }
    }
    function codeFor(user) { return String(user.id).replace(/-/g, "").slice(0, 8); }
    function siteBase() {
        return /^https?:$/.test(location.protocol) ? location.origin + "/" : "https://oqavira.com.ng/";
    }
    function linkFor(user) { return siteBase() + "?ref=" + codeFor(user); }
    function messageFor(link) {
        return "Hi! I'm using OQAVIRA to find trusted artisans, jobs and businesses near me, and to offer my own services. It's free to join: " + link;
    }

    /* ---------- 1. catch ?ref= from an invite link ---------- */
    (function captureRef() {
        let code = null;
        try { code = new URLSearchParams(location.search).get("ref"); } catch (e) { /* fine */ }
        if (!code || !/^[0-9a-fA-F]{8}$/.test(code)) return;
        lsSet("oqRef", code.toLowerCase());
        try {
            const u = new URL(location.href); u.searchParams.delete("ref");
            history.replaceState(null, "", u.pathname + (u.search || "") + u.hash);
        } catch (e) { /* fine */ }
    })();

    function inviteBanner() {
        if (!lsGet("oqRef") || document.getElementById("oqInviteBanner")) return;
        const bar = mk("div", "oq-inv-banner"); bar.id = "oqInviteBanner";
        bar.append(mk("span", "", "🎉 A friend invited you to OQAVIRA. Create your free account to get started."));
        const go = mk("button", "oq-inv-banner-go", "Create account"); go.type = "button";
        go.addEventListener("click", function () {
            try { showAuthCard(roleCard); roleCard.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { /* fine */ }
        });
        const x = mk("button", "oq-inv-banner-x", "✕"); x.type = "button"; x.setAttribute("aria-label", "Close");
        x.addEventListener("click", function () { bar.remove(); });
        bar.append(go, x);
        document.body.insertBefore(bar, document.body.firstChild);
    }
    setTimeout(async function () { if (!(await me())) inviteBanner(); }, 1200);

    /* ---------- 2. record the invite after sign-in ---------- */
    let claiming = false;
    async function claim() {
        const code = lsGet("oqRef");
        if (!code || claiming) return;
        claiming = true;
        try {
            const r = await sb.rpc("referral_claim", { p_code: code });
            if (r.error && !missing(r.error)) { claiming = false; return; }       // try again next time
        } catch (e) { claiming = false; return; }
        claiming = false;
        lsDel("oqRef");
        const b = document.getElementById("oqInviteBanner"); if (b) b.remove();
    }
    const prevShow = showDashboard;
    showDashboard = async function (user) {
        const out = await prevShow.apply(this, arguments);
        if (user) setTimeout(claim, 1500);
        return out;
    };

    /* ---------- 3. the invite screen ---------- */
    let panel = null;
    function closePanel() { if (panel) { panel.remove(); panel = null; document.body.classList.remove("oq-inv-lock"); } }

    async function open() {
        const user = await me();
        if (!user) { toast("Sign in to get your invite link."); return; }
        closePanel();
        const link = linkFor(user), text = messageFor(link);
        panel = mk("div", "oq-inv-ov");
        const card = mk("div", "oq-inv-card");
        const head = mk("div", "oq-inv-head");
        const close = mk("button", "oq-inv-close", "✕"); close.type = "button"; close.setAttribute("aria-label", "Close");
        close.addEventListener("click", closePanel);
        head.append(mk("h2", "", "👋 Invite friends"), close);
        card.append(head,
            mk("p", "oq-inv-intro", "Bring your friends, customers and fellow artisans. The more people on OQAVIRA, the more work and customers for everyone."));

        const linkBox = mk("div", "oq-inv-link", link);
        card.append(mk("strong", "", "Your personal link"), linkBox);

        const msg = mk("textarea", "oq-inv-msg"); msg.rows = 4; msg.value = text; msg.maxLength = 400;
        card.append(mk("strong", "", "Your message (you can edit it)"), msg);

        const wa = mk("a", "btn btn-gold btn-full", "Share on WhatsApp");
        wa.target = "_blank"; wa.rel = "noopener";
        function syncWa() { wa.href = "https://wa.me/?text=" + encodeURIComponent(msg.value); }
        msg.addEventListener("input", syncWa); syncWa();
        wa.addEventListener("click", function () { lsSet("oqInvited", "1"); });

        const copy = mk("button", "btn btn-outline btn-full", "Copy message"); copy.type = "button";
        copy.addEventListener("click", async function () {
            try { await navigator.clipboard.writeText(msg.value); toast("Copied. Paste it anywhere."); lsSet("oqInvited", "1"); }
            catch (e) { msg.select(); toast("Press and hold to copy."); }
        });
        const rows = mk("div", "oq-inv-actions"); rows.append(wa, copy);
        if (navigator.share) {
            const more = mk("button", "btn btn-outline btn-full", "More apps..."); more.type = "button";
            more.addEventListener("click", async function () {
                try { await navigator.share({ title: "OQAVIRA", text: msg.value }); lsSet("oqInvited", "1"); } catch (e) { /* cancelled */ }
            });
            rows.appendChild(more);
        }
        card.append(rows);

        const stat = mk("p", "oq-inv-stat", "");
        card.append(stat);
        card.append(mk("p", "oq-inv-small", "Only invite people you know. Never pay or promise anyone money to join."));
        panel.appendChild(card);
        panel.addEventListener("click", function (e) { if (e.target === panel) closePanel(); });
        document.body.appendChild(panel);
        document.body.classList.add("oq-inv-lock");

        try {
            const r = await sb.rpc("my_referral_stats");
            if (!r.error && r.data) {
                const n = Number(r.data.joined || 0);
                stat.textContent = n ? "🎉 " + n + (n === 1 ? " person has" : " people have") + " joined with your link." : "Nobody has joined with your link yet. Share it to get started!";
            }
        } catch (e) { /* stats are optional */ }
    }

    /* ---------- card in My Profile ---------- */
    function addProfileCard() {
        const pnl = document.getElementById("profilePanel");
        if (!pnl || pnl.classList.contains("hidden") || pnl.querySelector(".oq-inv-box")) return;
        const box = mk("div", "oq-privacy-box oq-inv-box");
        const btn = mk("button", "btn btn-gold", "Get my invite link"); btn.type = "button";
        btn.addEventListener("click", open);
        box.append(mk("h3", "", "👋 Invite friends"), mk("p", "", "Share OQAVIRA on WhatsApp with your own personal link."), btn);
        const anchor = pnl.querySelector(".oq-2fa-box") || pnl.querySelector(".oq-push-box") || pnl.querySelector(".profile-blocked") || pnl.querySelector(".role-management");
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor); else pnl.appendChild(box);
    }
    setInterval(addProfileCard, 1500);

    /* ---------- About me (bio) form ---------- */
    let bioPanel = null;
    function closeBio() { if (bioPanel) { bioPanel.remove(); bioPanel = null; document.body.classList.remove("oq-inv-lock"); } }

    async function openBio() {
        const user = await me();
        if (!user) { toast("Sign in first."); return; }
        closeBio();
        let current = "";
        try {
            const r = await sb.from("profiles").select("bio").eq("user_id", user.id).maybeSingle();
            if (!r.error && r.data && r.data.bio) current = String(r.data.bio);
        } catch (e) { /* start empty */ }

        bioPanel = mk("div", "oq-inv-ov");
        const card = mk("div", "oq-inv-card");
        const head = mk("div", "oq-inv-head");
        const close = mk("button", "oq-inv-close", "✕"); close.type = "button"; close.setAttribute("aria-label", "Close");
        close.addEventListener("click", closeBio);
        head.append(mk("h2", "", "✍️ About you"), close);
        card.append(head, mk("p", "oq-inv-intro", "Tell people who you are and what you do. This shows on your public profile, so customers can trust you. Do not put your phone number or address here."));

        const ta = mk("textarea", "oq-inv-msg"); ta.rows = 6; ta.maxLength = 300; ta.value = current;
        ta.placeholder = "Example: I am a tailor in Surulere with 8 years of experience. I make men's and women's wear and I deliver on time.";
        const count = mk("div", "oq-inv-small", "");
        const msg = mk("p", "oq-2fa-msg");
        function upd() { count.textContent = ta.value.length + " / 300 (write at least 10 characters)"; }
        ta.addEventListener("input", upd); upd();
        const save = mk("button", "btn btn-gold btn-full", "Save"); save.type = "button";
        card.append(ta, count, msg, save);
        bioPanel.appendChild(card);
        bioPanel.addEventListener("click", function (e) { if (e.target === bioPanel) closeBio(); });
        document.body.appendChild(bioPanel);
        document.body.classList.add("oq-inv-lock");
        setTimeout(function () { try { ta.focus(); } catch (e) { /* fine */ } }, 50);

        save.addEventListener("click", async function () {
            const text = ta.value.trim();
            if (text.length < 10) { msg.textContent = "Write at least 10 characters about yourself."; return; }
            save.disabled = true; save.textContent = "Saving...";
            try {
                const r = await sb.from("profiles").update({ bio: text }).eq("user_id", user.id).select("user_id");
                if (r.error) throw r.error;
                if (!r.data || !r.data.length) throw new Error("not saved");
                toast("Saved ✅");
                closeBio();
                checkAt = 0; paintChecklist(); refreshMyBio(true);
            } catch (e) {
                msg.textContent = "Could not save. Please try again.";
                save.disabled = false; save.textContent = "Save";
            }
        });
    }

    let bioAt = 0, bioBusy = false;
    async function refreshMyBio(force) {
        const pnl = document.getElementById("profilePanel");
        if (!pnl || pnl.classList.contains("hidden") || bioBusy) return;
        if (!force && Date.now() - bioAt < 8000) return;
        bioBusy = true;
        try {
            const user = await me();
            if (!user) return;
            const r = await sb.from("profiles").select("bio").eq("user_id", user.id).maybeSingle();
            const text = (!r.error && r.data && r.data.bio) ? String(r.data.bio).trim() : "";
            bioAt = Date.now();

            // under the photo
            let line = pnl.querySelector(".oq-mybio");
            if (!line) {
                const area = pnl.querySelector(".profile-picture-area");
                if (!area) return;
                line = mk("div", "oq-mybio");
                area.after(line);
            }
            line.replaceChildren();
            if (text) {
                line.append(mk("strong", "", "About me"), mk("p", "", text));
            } else {
                const add = mk("button", "oq-start-hide", "✍️ Add a short bio"); add.type = "button";
                add.addEventListener("click", openBio);
                line.appendChild(add);
            }
            // in the About you card
            const prev = pnl.querySelector(".oq-about-preview");
            if (prev) { prev.textContent = text ? "“" + text + "”" : "You have not written a bio yet."; }
        } catch (e) { /* fine */ } finally { bioBusy = false; }
    }

    function addAboutCard() {
        const pnl = document.getElementById("profilePanel");
        if (!pnl || pnl.classList.contains("hidden")) return;
        refreshMyBio(false);
        if (pnl.querySelector(".oq-about-box")) return;
        const box = mk("div", "oq-privacy-box oq-about-box");
        const btn = mk("button", "btn btn-outline", "Write or edit my bio"); btn.type = "button";
        btn.addEventListener("click", openBio);
        box.append(mk("h3", "", "✍️ About you"), mk("p", "oq-about-preview", "Loading..."), mk("p", "", "A short description of who you are and what you do. It appears on your public profile."), btn);
        const anchor = pnl.querySelector(".oq-inv-box") || pnl.querySelector(".oq-2fa-box") || pnl.querySelector(".oq-push-box") || pnl.querySelector(".profile-blocked");
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(box, anchor); else pnl.appendChild(box);
    }
    setInterval(addAboutCard, 1500);

    /* ---------- 4. get-started checklist on the dashboard ---------- */
    let checkAt = 0, checking = false;
    async function stateFor(user) {
        let prof = null;
        let r = await sb.from("profiles").select("avatar_url, profile_photo_url, bio").eq("user_id", user.id).maybeSingle();
        if (r.error) r = await sb.from("profiles").select("avatar_url, profile_photo_url").eq("user_id", user.id).maybeSingle();
        prof = r.data || {};
        const hasCols = r.error ? false : true;
        let roles = [];
        try { roles = await loadUserRoles(user); } catch (e) { roles = []; }
        let services = null;
        if (roles.indexOf("service_provider") !== -1) {
            try {
                const s = await sb.from("services").select("id", { count: "exact", head: true }).eq("provider_id", user.id);
                services = s.error ? null : (s.count || 0);
            } catch (e) { services = null; }
        }
        return { prof: prof, hasCols: hasCols, services: services };
    }

    function goProfile() {
        const b = document.getElementById("openProfileBtn"); if (b) b.click();
    }
    function goService() {
        const b = document.getElementById("openProviderDashboardBtn"); if (b) b.click();
    }

    function buildSteps(st) {
        const p = st.prof || {};
        const steps = [
            { done: !!(p.avatar_url || p.profile_photo_url), text: "Add a profile photo", help: "Profiles with a photo get far more trust.", go: goProfile, label: "Add photo" }
        ];
        if (st.hasCols) {
            steps.push({ done: !!(p.bio && String(p.bio).trim().length >= 10), text: "Write a short bio", help: "Say who you are and what you do.", go: openBio, label: "Write bio" });
        }
        if (st.services !== null) {
            steps.push({ done: st.services > 0, text: "Post your first service", help: "Add a photo, a price and your area.", go: goService, label: "Post service" });
        }
        steps.push({ done: lsGet("oqInvited") === "1", text: "Invite a friend", help: "Share your link on WhatsApp.", go: open, label: "Invite" });
        return steps;
    }

    async function paintChecklist() {
        if (checking) return;
        const dash = document.getElementById("dashboard");
        const welcome = dash && dash.querySelector(".dashboard-welcome");
        const existing = document.getElementById("oqStart");
        if (!dash || dash.classList.contains("hidden") || !welcome) { if (existing) existing.remove(); return; }
        if (document.querySelector(".oq-welcome")) return;
        checking = true;
        try {
            const user = await me();
            if (!user) { if (existing) existing.remove(); return; }
            if (lsGet("oqStartHide_" + user.id) === "1") { if (existing) existing.remove(); return; }
            const st = await stateFor(user);
            const steps = buildSteps(st);
            const done = steps.filter(function (s) { return s.done; }).length;
            if (done === steps.length) { if (existing) existing.remove(); lsSet("oqStartHide_" + user.id, "1"); return; }

            const sec = mk("section", "oq-start"); sec.id = "oqStart";
            const head = mk("div", "oq-start-head");
            head.append(mk("strong", "", "✅ Get started: " + done + " of " + steps.length + " done"));
            const hide = mk("button", "oq-start-hide", "Hide"); hide.type = "button";
            hide.addEventListener("click", function () { lsSet("oqStartHide_" + user.id, "1"); sec.remove(); });
            head.appendChild(hide);
            const bar = mk("div", "oq-start-bar"); const fill = mk("span"); fill.style.width = Math.round(100 * done / steps.length) + "%"; bar.appendChild(fill);
            const list = mk("ul", "oq-start-list");
            steps.forEach(function (s) {
                const li = mk("li", s.done ? "done" : "");
                li.append(mk("span", "oq-start-tick", s.done ? "✔" : "○"));
                const t = mk("div", "oq-start-text"); t.append(mk("strong", "", s.text), mk("small", "", s.help));
                li.appendChild(t);
                if (!s.done) {
                    const b = mk("button", "btn btn-outline oq-start-go", s.label); b.type = "button";
                    b.addEventListener("click", s.go);
                    li.appendChild(b);
                }
                list.appendChild(li);
            });
            sec.append(head, bar, list);
            if (existing) existing.replaceWith(sec); else welcome.after(sec);
        } catch (e) { console.error("Checklist:", e); }
        finally { checking = false; }
    }
    setInterval(function () {
        const dash = document.getElementById("dashboard");
        if (!dash || dash.classList.contains("hidden")) return;
        if (!document.getElementById("oqStart") || Date.now() - checkAt > 20000) { checkAt = Date.now(); paintChecklist(); }
    }, 2500);

    window.OqGrowth = { openInvite: open, openBio: openBio, refreshChecklist: paintChecklist };
})();


/* =====================================================
   BOTTOM NAVIGATION BAR + NOTIFICATION SETTINGS  (OqNav)
   What it is: a bar that stays at the bottom of the screen on
   phones, with Home, Explore, Messages, Alerts and Me, and red
   unread numbers. No more scrolling down to reach Messages.
   Needs oqavira-alerts.sql only for the message count and the
   settings card; the bar itself works without it.
===================================================== */
(function () {
    "use strict";

    const sb = supabaseClient;
    function mk(tag, cls, text) {
        const n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text != null) n.textContent = text;
        return n;
    }
    function $(id) { return document.getElementById(id); }
    function shown(id) { const e = $(id); return !!e && !e.classList.contains("hidden"); }
    function toast(m) { if (window.OqTools && window.OqTools.toast) window.OqTools.toast(m); }
    function missing(e) { return !!e && /PGRST202|42883|Could not find the function|does not exist/i.test(String(e.code || "") + " " + String(e.message || "")); }
    const SVG = "http://www.w3.org/2000/svg";
    function icon(paths) {
        const s = document.createElementNS(SVG, "svg");
        s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", "24"); s.setAttribute("height", "24");
        s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "1.9");
        s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true");
        paths.forEach(function (p) {
            const el = document.createElementNS(SVG, p[0]);
            Object.keys(p[1]).forEach(function (k) { el.setAttribute(k, p[1][k]); });
            s.appendChild(el);
        });
        return s;
    }
    const ICONS = {
        home: [["path", { d: "M3 11.5 12 4l9 7.5" }], ["path", { d: "M5.5 10v10h4.5v-6h4v6h4.5V10" }]],
        explore: [["circle", { cx: 12, cy: 12, r: 9.5 }], ["polygon", { points: "15.8 8.2 13.6 13.6 8.2 15.8 10.4 10.4 15.8 8.2" }]],
        messages: [["path", { d: "M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" }]],
        alerts: [["path", { d: "M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" }], ["path", { d: "M13.7 21a2 2 0 0 1-3.4 0" }]],
        me: [["path", { d: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" }], ["circle", { cx: 12, cy: 7, r: 4 }]]
    };
    const ITEMS = [
        { id: "home", label: "Home" }, { id: "explore", label: "Explore" }, { id: "messages", label: "Messages" },
        { id: "alerts", label: "Alerts" }, { id: "me", label: "Me" }
    ];
    const SECTIONS = ["servicesMarketplace", "jobsMarketplace", "businessMarketplace", "communityFeed", "profilePanel",
        "providerDashboard", "providerVerificationSection", "employerApplicantsDashboard", "myApplicationsSection",
        "helpCentrePage", "termsOfUsePage", "privacyPolicyPage", "messagesSection"];
    const EXPLORE = ["servicesMarketplace", "jobsMarketplace", "businessMarketplace", "communityFeed"];

    let nav = null, sheet = null, typing = false;
    const counts = { messages: 0, alerts: 0 };
    let msgMissing = false, notMissing = false;

    function goHome() {
        if (window.OqTools && window.OqTools.close) { try { window.OqTools.close(); } catch (e) { /* fine */ } }
        closeSheet();
        SECTIONS.forEach(function (id) {
            if (!shown(id)) return;
            const sec = $(id);
            const btns = sec.querySelectorAll("button, a");
            for (const b of btns) {
                if (/backToDashboard/i.test(b.id || "") || /^\s*(←|‹)?\s*back/i.test(b.textContent || "")) { b.click(); return; }
            }
            sec.classList.add("hidden");
        });
        window.scrollTo({ top: 0, behavior: "smooth" });
    }
    function after(fn) { goHome(); setTimeout(fn, 160); }

    function closeSheet() { if (sheet) { sheet.remove(); sheet = null; } }
    function openExplore() {
        if (sheet) { closeSheet(); return; }
        sheet = mk("div", "oq-nav-sheet");
        const items = [
            ["🛠️", "Find services", function () { const b = document.querySelector('[data-dashboard="services"]'); if (b) b.click(); }],
            ["💼", "Find jobs", function () { const b = document.querySelector('[data-dashboard="jobs"]'); if (b) b.click(); }],
            ["🏢", "Businesses", function () { const b = document.querySelector('[data-dashboard="business"]'); if (b) b.click(); }],
            ["👥", "Community", function () { const b = $("openCommunityBtn"); if (b) b.click(); }]
        ];
        items.forEach(function (it) {
            const b = mk("button", "oq-nav-sheet-item"); b.type = "button";
            b.append(mk("span", "oq-nav-sheet-ico", it[0]), mk("span", "", it[1]));
            b.addEventListener("click", function () { after(it[2]); });
            sheet.appendChild(b);
        });
        document.body.appendChild(sheet);
    }

    function go(id) {
        if (id === "home") { goHome(); return; }
        if (id === "explore") { openExplore(); return; }
        if (id === "messages") { after(function () { const b = $("openMessagesBtn"); if (b) b.click(); }); return; }
        if (id === "alerts") { closeSheet(); if (window.OqTools && window.OqTools.open) window.OqTools.open("notifications"); return; }
        if (id === "me") { after(function () { const b = $("openProfileBtn"); if (b) b.click(); }); }
    }

    function build() {
        if (nav) return;
        nav = mk("nav", "oq-nav hidden"); nav.id = "oqBottomNav"; nav.setAttribute("aria-label", "Main navigation");
        ITEMS.forEach(function (it) {
            const b = mk("button", "oq-nav-btn"); b.type = "button"; b.dataset.nav = it.id; b.setAttribute("aria-label", it.label);
            const ico = mk("span", "oq-nav-ico"); ico.appendChild(icon(ICONS[it.id]));
            ico.appendChild(mk("span", "oq-nav-badge hidden", ""));
            b.append(ico, mk("span", "oq-nav-label", it.label));
            b.addEventListener("click", function () { go(it.id); });
            nav.appendChild(b);
        });
        document.body.appendChild(nav);
        document.addEventListener("click", function (e) { if (sheet && !sheet.contains(e.target) && !nav.contains(e.target)) closeSheet(); });
    }

    function paintBadges() {
        if (!nav) return;
        [["messages", counts.messages], ["alerts", counts.alerts]].forEach(function (p) {
            const el = nav.querySelector('[data-nav="' + p[0] + '"] .oq-nav-badge');
            if (!el) return;
            if (p[1] > 0) { el.textContent = p[1] > 99 ? "99+" : String(p[1]); el.classList.remove("hidden"); }
            else el.classList.add("hidden");
        });
        try { if (navigator.setAppBadge) { const t = counts.messages + counts.alerts; if (t > 0) navigator.setAppBadge(t); else navigator.clearAppBadge(); } } catch (e) { /* not supported */ }
    }

    async function pollCounts() {
        const dash = $("dashboard");
        if (!dash || dash.classList.contains("hidden") || document.hidden) return;
        try {
            if (!msgMissing) {
                const r = await sb.rpc("my_unread_messages");
                if (r.error) { if (missing(r.error)) msgMissing = true; } else counts.messages = Number(r.data) || 0;
            }
            if (!notMissing) {
                const r2 = await sb.rpc("notifications_unread_count");
                if (r2.error) { if (missing(r2.error)) notMissing = true; } else counts.alerts = Number(r2.data) || 0;
            }
        } catch (e) { /* try again soon */ }
        paintBadges();
    }

    function visibleNow() {
        if (window.innerWidth > 900) return false;
        if (!shown("dashboard")) return false;
        if (shown("adminDashboard") || shown("messagesSection")) return false;
        if (document.body.classList.contains("oq-2fa-lock") || document.body.classList.contains("oq-inv-lock")) return false;
        if (document.querySelector(".ocm-story-viewer, .oq-viewer, .oq-call")) return false;
        return !typing;
    }
    function activeNow() {
        if (shown("profilePanel")) return "me";
        if (EXPLORE.some(shown)) return "explore";
        return "home";
    }
    function sync() {
        build();
        const on = visibleNow();
        nav.classList.toggle("hidden", !on);
        document.body.classList.toggle("oq-has-nav", on);
        if (!on) closeSheet();
        const a = activeNow();
        nav.querySelectorAll(".oq-nav-btn").forEach(function (b) { b.classList.toggle("active", b.dataset.nav === a); });
    }
    setInterval(sync, 700);
    setInterval(pollCounts, 40000);
    setTimeout(pollCounts, 2500);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) pollCounts(); });
    // coming back from a screen (messages, alerts) refreshes the numbers
    setInterval(function () { if (!shown("messagesSection") && !document.hidden) pollCounts(); }, 15000);

    document.addEventListener("focusin", function (e) {
        const t = e.target;
        if (!t) return;
        const textLike = t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable ||
            (t.tagName === "INPUT" && !/^(checkbox|radio|button|submit|range|file|color|image|reset)$/i.test(t.type || "text"));
        if (textLike) { typing = true; sync(); }
    });
    document.addEventListener("focusout", function () { setTimeout(function () { typing = false; sync(); }, 250); });

    /* ---------- notification settings card (My Profile) ---------- */
    const CATS = [
        ["messages", "💬 Messages", "New private messages"],
        ["bookings", "📅 Bookings", "Requests and answers about services"],
        ["jobs", "💼 Jobs", "New applications and application updates"],
        ["community", "👥 Community", "Comments, replies and reviews"],
        ["announcements", "📢 Announcements", "News from OQAVIRA"]
    ];
    let prefsMissing = false;

    async function addSettingsCard() {
        const pnl = $("profilePanel");
        if (!pnl || pnl.classList.contains("hidden") || prefsMissing || pnl.querySelector(".oq-nset-box")) return;
        let prefs = null;
        try {
            const r = await sb.rpc("my_notification_prefs");
            if (r.error) { if (missing(r.error)) prefsMissing = true; return; }
            prefs = r.data;
        } catch (e) { return; }
        if (!prefs || pnl.querySelector(".oq-nset-box")) return;

        const box = mk("div", "oq-privacy-box oq-nset-box");
        box.append(mk("h3", "", "🔔 Notification settings"), mk("p", "", "Choose what OQAVIRA may alert you about. Important account and safety messages always arrive."));
        CATS.forEach(function (c) {
            const row = mk("label", "oq-nset-row");
            const text = mk("span", "oq-nset-text"); text.append(mk("strong", "", c[1]), mk("small", "", c[2]));
            const sw = mk("span", "adm-switch");
            const input = mk("input"); input.type = "checkbox"; input.checked = prefs[c[0]] !== false;
            sw.append(input, mk("span", "adm-knob"));
            row.append(text, sw);
            input.addEventListener("change", async function () {
                prefs[c[0]] = input.checked;
                const r = await sb.rpc("set_notification_prefs", { p: prefs });
                if (r.error) { input.checked = !input.checked; prefs[c[0]] = input.checked; toast("Could not save. Try again."); }
                else toast(input.checked ? "Turned on" : "Turned off");
            });
            box.appendChild(row);
        });
        const anchor = pnl.querySelector(".oq-push-box");
        if (anchor && anchor.parentNode) anchor.after(box); else pnl.appendChild(box);
    }
    setInterval(addSettingsCard, 1800);

    window.OqNav = { refresh: pollCounts, home: goHome };
})();


;
/* =====================================================
   OQAVIRA TRUST: footer links, shareable profile links,
   and the "show my phone number" switch (off by default).
===================================== */
(function () {
    const sb = supabaseClient;
    const $ = function (id) { return document.getElementById(id); };
    function mk(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
    function toast(m) { try { if (window.OqTools && OqTools.toast) OqTools.toast(m); } catch (e) { /* ignore */ } }

    /* ---------- footer links ---------- */
    function openPage(id) {
        ["termsOfUsePage", "privacyPolicyPage", "helpCentrePage"].forEach(function (x) { const n = $(x); if (n) n.classList.add("hidden"); });
        const n = $(id);
        if (n) { n.classList.remove("hidden"); window.scrollTo(0, 0); }
    }
    document.addEventListener("click", function (e) {
        const b = e.target.closest && e.target.closest("[data-legal-open]");
        if (!b) return;
        e.preventDefault();
        openPage(b.getAttribute("data-legal-open"));
    });

    /* ---------- shareable profile links (?u=<id>) ---------- */
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    try {
        const u = new URLSearchParams(location.search).get("u");
        if (u && UUID.test(u)) {
            localStorage.setItem("oqOpenUser", u);
            const clean = new URL(location.href);
            clean.searchParams.delete("u");
            history.replaceState(null, "", clean.pathname + clean.search + clean.hash);
        }
    } catch (e) { /* ignore */ }

    function profileLink(id) { return location.origin + location.pathname + "?u=" + id; }

    async function shareProfile(id, name) {
        const url = profileLink(id);
        const text = (name ? name + " on OQAVIRA" : "OQAVIRA profile") + " - services, jobs and businesses you can trust.";
        try { if (navigator.share) { await navigator.share({ title: "OQAVIRA", text: text, url: url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
        try { await navigator.clipboard.writeText(url); toast("Profile link copied"); }
        catch (e) { window.prompt("Copy this link", url); }
    }

    function tryOpenShared() {
        let u = null;
        try { u = localStorage.getItem("oqOpenUser"); } catch (e) { return; }
        if (!u) return;
        const dash = $("dashboard");
        if (!dash || dash.classList.contains("hidden") || typeof window.oqOpenProfile !== "function") return;
        try { localStorage.removeItem("oqOpenUser"); } catch (e) { /* ignore */ }
        window.oqOpenProfile(u, "");
    }
    setInterval(tryOpenShared, 1200);

    /* ---------- profile screen extras: share link + call ---------- */
    let phoneRpcMissing = false;
    function digits(p) { return String(p || "").replace(/[^\d]/g, ""); }

    function decorateProfile(head, id, name, myId) {
        if (!id) return;
        const share = mk("button", "oq-btn oq-btn-wide oq-prof-share", "🔗 Share this profile");
        share.type = "button";
        share.addEventListener("click", function () { shareProfile(id, name); });
        head.appendChild(share);

        if (id === myId || phoneRpcMissing) return;
        sb.rpc("get_contact_phone", { p_user: id }).then(function (r) {
            if (r.error) { if (/function|schema cache|does not exist/i.test(String(r.error.message))) phoneRpcMissing = true; return; }
            const phone = digits(r.data);
            if (!phone) return;
            const call = mk("a", "oq-btn oq-btn-wide oq-prof-call", "📞 Call " + (String(name).split(" ")[0] || ""));
            call.href = "tel:+" + phone;
            share.before(call);
        }, function () { /* ignore */ });
    }

    /* ---------- "show my phone number" switch in My Profile ---------- */
    let sharingMissing = false;
    async function addPhoneSwitch() {
        const pnl = $("profilePanel");
        if (!pnl || pnl.classList.contains("hidden") || sharingMissing || pnl.querySelector(".oq-phone-box")) return;
        let st = null;
        try {
            const r = await sb.rpc("my_contact_sharing");
            if (r.error) { if (/function|schema cache|does not exist/i.test(String(r.error.message))) sharingMissing = true; return; }
            st = r.data;
        } catch (e) { return; }
        if (!st || pnl.querySelector(".oq-phone-box")) return;

        const box = mk("div", "oq-privacy-box oq-phone-box");
        box.append(mk("h3", "", "📞 Phone privacy"));
        const row = mk("label", "oq-nset-row");
        const text = mk("span", "oq-nset-text");
        text.append(mk("strong", "", "Show my phone number"),
            mk("small", "", st.has_phone ? "Off by default. When on, people who open your profile see a Call button. Your number itself is never shown as text." : "Add a phone number first (it is saved when you sign up)."));
        const sw = mk("span", "adm-switch");
        const input = mk("input"); input.type = "checkbox"; input.checked = !!st.show_phone; input.disabled = !st.has_phone;
        sw.append(input, mk("span", "adm-knob"));
        row.append(text, sw);
        input.addEventListener("change", async function () {
            const r = await sb.rpc("set_contact_sharing", { p_show: input.checked });
            if (r.error) { input.checked = !input.checked; toast("Could not save. Try again."); }
            else toast(input.checked ? "People can now call you from your profile" : "Your phone is private again");
        });
        box.appendChild(row);
        const anchor = pnl.querySelector(".oq-nset-box") || pnl.querySelector(".oq-push-box");
        if (anchor && anchor.parentNode) anchor.after(box); else pnl.appendChild(box);
    }
    setInterval(addPhoneSwitch, 1900);

    window.OqTrust = { decorateProfile: decorateProfile, shareProfile: shareProfile, openPage: openPage };
})();


;
/* =====================================================
   OQAVIRA TRUST BADGE
   "ID verified": an admin approved the provider's ID and certificate.
   "Approved business": an admin approved the business listing.
   Shown on posts, service cards, profiles; status card in My Profile.
===================================================== */
(function () {
    const sb = supabaseClient;
    const cache = new Map();
    let available = null;
    let batch = null;

    function mk(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
    const NS = "http://www.w3.org/2000/svg";

    function shield(kind) {
        const svg = document.createElementNS(NS, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("class", "oq-badge-ico");
        svg.setAttribute("aria-hidden", "true");
        const body = document.createElementNS(NS, "path");
        body.setAttribute("d", "M12 1.8l8 3v6.2c0 5.1-3.3 9.2-8 11.2-4.7-2-8-6.100-8-11.200V4.800z");
        body.setAttribute("class", "oq-badge-shield");
        const tick = document.createElementNS(NS, "path");
        tick.setAttribute("d", "M7.900 12.200l2.800 2.800 5.600-5.800");
        tick.setAttribute("class", "oq-badge-tick");
        svg.append(body, tick);
        return svg;
    }

    function load(ids) {
        const need = Array.from(new Set(ids)).filter(function (id) { return id && !cache.has(id); });
        if (available === false) return Promise.resolve(false);
        if (!need.length) return Promise.resolve(available === true);
        if (!batch) {
            batch = { ids: new Set(), promise: null };
            batch.promise = new Promise(function (resolve) {
                setTimeout(async function () {
                    const mine = batch; batch = null;
                    const list = Array.from(mine.ids);
                    try {
                        const r = await sb.rpc("verified_people", { p_ids: list });
                        if (r.error) {
                            if (/function|schema cache|does not exist/i.test(String(r.error.message))) available = false;
                            resolve(false); return;
                        }
                        available = true;
                        list.forEach(function (id) { cache.set(id, null); });
                        (r.data || []).forEach(function (row) { cache.set(row.user_id, { kind: row.kind, since: row.since }); });
                        resolve(true);
                    } catch (e) { resolve(false); }
                }, 60);
            });
        }
        need.forEach(function (id) { batch.ids.add(id); });
        return batch.promise;
    }

    function get(id) { return cache.get(id) || null; }

    function label(info) { return info.kind === "business" ? "Approved business" : "ID verified"; }

    function make(id, opts) {
        const info = get(id);
        if (!info) return null;
        const b = mk("span", "oq-badge oq-badge-" + info.kind + (opts && opts.label ? " has-label" : ""));
        b.title = info.kind === "business"
            ? "Approved business: the OQAVIRA team reviewed this business"
            : "ID verified: the OQAVIRA team reviewed this provider's ID and certificate";
        b.appendChild(shield(info.kind));
        if (opts && opts.label) b.appendChild(mk("span", "oq-badge-text", label(info)));
        return b;
    }

    function slot(id, opts) {
        const s = mk("span", "oq-badge-slot");
        if (!id || available === false) return s;
        load([id]).then(function () {
            const b = make(id, opts);
            if (b) s.replaceWith(b);
        });
        return s;
    }

    function monthYear(v) {
        if (!v) return "";
        const d = new Date(v);
        return isNaN(d) ? "" : d.toLocaleDateString("en-NG", { month: "long", year: "numeric" });
    }

    function panel(id) {
        const info = get(id);
        const box = mk("div", "oq-trust oq-trust-" + info.kind);
        const top = mk("div", "oq-trust-top");
        const ic = shield(info.kind); ic.setAttribute("class", "oq-badge-ico oq-trust-ico");
        const t = mk("div", "oq-trust-title");
        t.append(mk("strong", "", info.kind === "business" ? "Approved business" : "ID verified provider"));
        const since = monthYear(info.since);
        if (since) t.append(mk("small", "", "Verified since " + since));
        top.append(ic, t);
        box.appendChild(top);
        const list = mk("ul", "oq-trust-list");
        (info.kind === "business"
            ? ["Business details reviewed by the OQAVIRA team", "Listing approved before it went public"]
            : ["Identity document reviewed by the OQAVIRA team", "Professional certificate reviewed", "Approved by an OQAVIRA admin"]
        ).forEach(function (x) { list.appendChild(mk("li", "", x)); });
        box.appendChild(list);
        box.appendChild(mk("p", "oq-trust-note", "A badge shows OQAVIRA checked these documents. It is not a guarantee. Agree the price and the work in writing, and never pay in full before the job is done."));
        return box;
    }

    window.OqBadge = { load: load, get: get, make: make, slot: slot, panel: panel };

    /* ---------- "Get verified" card in My Profile ---------- */
    let missing = false;
    async function addStatusCard() {
        const pnl = document.getElementById("profilePanel");
        if (!pnl || pnl.classList.contains("hidden") || missing || pnl.querySelector(".oq-vstat")) return;
        let st = null;
        try {
            const r = await sb.rpc("my_verification");
            if (r.error) { if (/function|schema cache|does not exist/i.test(String(r.error.message))) missing = true; return; }
            st = r.data;
        } catch (e) { return; }
        if (!st || pnl.querySelector(".oq-vstat")) return;

        const box = mk("div", "oq-privacy-box oq-vstat oq-vstat-" + st.status);
        const status = st.status;
        if (status === "approved") {
            box.append(mk("h3", "", "🛡️ You are ID verified"));
            box.append(mk("p", "", "Your badge shows on your posts, services and profile. Customers can see that the OQAVIRA team checked your documents."));
        } else if (status === "pending") {
            box.append(mk("h3", "", "⏳ Verification under review"));
            box.append(mk("p", "", "The OQAVIRA team is checking your documents. You will get a notification when it is done."));
        } else if (status === "rejected") {
            box.append(mk("h3", "", "Verification was not approved"));
            box.append(mk("p", "", st.reason ? "Reason: " + st.reason : "The team could not approve the documents you sent."));
            box.append(mk("p", "oq-note", "Message OQAVIRA support from Help Centre to try again."));
        } else {
            box.append(mk("h3", "", "🛡️ Get your ID verified badge"));
            box.append(mk("p", "", "Upload your ID and a certificate or proof of your work. After the OQAVIRA team approves them, a gold badge shows on your services, posts and profile. Verified providers get more trust and more messages."));
            const go = mk("button", "oq-btn oq-btn-gold oq-btn-wide", "Start verification");
            go.type = "button";
            go.addEventListener("click", function () {
                const sec = document.getElementById("providerVerificationSection");
                if (!sec) return;
                if (window.OqNav && window.OqNav.home) window.OqNav.home();
                setTimeout(function () { sec.classList.remove("hidden"); sec.scrollIntoView({ behavior: "smooth", block: "start" }); }, 150);
            });
            box.append(go);
        }
        const anchor = pnl.querySelector(".oq-mybio") || pnl.querySelector(".profile-picture-area");
        if (anchor && anchor.parentNode) anchor.after(box); else pnl.appendChild(box);
    }
    setInterval(addStatusCard, 2100);
})();


;
/* =====================================================
   OQAVIRA MANAGE LISTINGS
   - Providers: "My services" with Remove, and Remove for finished bookings
   - Admins: "All listings" screen to remove any service, job, business or booking
   Needs oqavira-manage.sql.
===================================================== */
(function () {
    const sb = supabaseClient;
    const $ = function (id) { return document.getElementById(id); };
    function mk(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null && text !== "") n.textContent = text; return n; }
    function toast(m) { try { if (window.OqTools && OqTools.toast) { OqTools.toast(m); return; } } catch (e) { /* ignore */ } alert(m); }
    function isMissing(e) { return !!e && /function|schema cache|does not exist/i.test(String(e.message || "")); }
    const SETUP = "This needs oqavira-manage.sql to be run in Supabase first.";

    /* ---------- providers ---------- */
    async function removeBooking(id, button) {
        if (!window.confirm("Remove this request from your list? This cannot be undone.")) return;
        if (button) button.disabled = true;
        const r = await sb.rpc("delete_my_booking", { p_id: id });
        if (r.error) { toast(isMissing(r.error) ? SETUP : "Could not remove it. Try again."); if (button) button.disabled = false; return; }
        if (r.data === "active") { toast("Finish or decline this job first."); if (button) button.disabled = false; return; }
        if (r.data === "in_use") { toast("This request is linked to other records and cannot be removed."); if (button) button.disabled = false; return; }
        toast("Removed");
        if (typeof loadProviderBookings === "function") loadProviderBookings();
    }

    async function paintMyServices(box) {
        const list = box.querySelector(".oq-ms-list");
        const r = await sb.rpc("my_services");
        if (r.error) {
            list.replaceChildren(mk("p", "oq-note", isMissing(r.error) ? SETUP : "Could not load your services."));
            return;
        }
        const rows = r.data || [];
        if (!rows.length) { list.replaceChildren(mk("p", "oq-note", "You have no live services. Post one from the dashboard.")); return; }
        list.replaceChildren();
        rows.forEach(function (row) {
            const line = mk("div", "oq-ms-row");
            const text = mk("div", "oq-ms-text");
            text.append(mk("strong", "", row.title || "Service"));
            text.append(mk("small", "", [row.category, row.is_verified ? "Live" : "Waiting for approval"].filter(Boolean).join(" · ")));
            const del = mk("button", "btn btn-outline oq-remove-btn", "🗑 Remove");
            del.type = "button";
            del.addEventListener("click", async function () {
                if (!window.confirm("Remove \"" + (row.title || "this service") + "\"? It disappears from OQAVIRA. Your past bookings and reviews stay safe.")) return;
                del.disabled = true;
                const d = await sb.rpc("delete_my_service", { p_id: row.id });
                if (d.error || d.data !== "ok") { toast(d.error && isMissing(d.error) ? SETUP : "Could not remove it."); del.disabled = false; return; }
                toast("Service removed");
                paintMyServices(box);
            });
            line.append(text, del);
            list.appendChild(line);
        });
    }

    function ensureMyServices() {
        const dash = $("providerDashboard");
        if (!dash || dash.classList.contains("hidden") || dash.querySelector(".oq-ms-box")) return;
        const anchor = dash.querySelector(".provider-bookings");
        if (!anchor) return;
        const box = mk("div", "oq-ms-box");
        box.append(mk("h3", "", "My services"), mk("div", "oq-ms-list"));
        box.querySelector(".oq-ms-list").appendChild(mk("p", "oq-note", "Loading..."));
        anchor.before(box);
        paintMyServices(box);
    }
    setInterval(ensureMyServices, 1500);

    window.OqManage = { removeBooking: removeBooking };

    /* ---------- admins: all listings ---------- */
    const KINDS = [["service", "🔧 Services"], ["job", "💼 Jobs"], ["business", "🏢 Businesses"], ["booking", "📅 Requests"]];
    let kind = "service";
    let timer = null;

    async function adminLoad() {
        const list = $("adminListingsList");
        if (!list) return;
        const tabs = $("adminListingsTabs");
        if (tabs && !tabs.dataset.bound) {
            tabs.dataset.bound = "1";
            KINDS.forEach(function (k) {
                const b = mk("button", "oq-chip", k[1]);
                b.type = "button"; b.dataset.kind = k[0];
                b.addEventListener("click", function () { kind = k[0]; adminLoad(); });
                tabs.appendChild(b);
            });
            const search = $("adminListingsSearch");
            if (search) search.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(adminLoad, 350); });
        }
        if (tabs) Array.from(tabs.children).forEach(function (b) { b.classList.toggle("active", b.dataset.kind === kind); });

        list.replaceChildren(mk("p", "", "Loading..."));
        const q = (($("adminListingsSearch") || {}).value || "").trim();
        const r = await sb.rpc("admin_list_listings", { p_kind: kind, p_q: q || null, p_limit: 150 });
        if (r.error) {
            list.replaceChildren(mk("p", "", isMissing(r.error) ? SETUP : "Could not load: " + r.error.message));
            return;
        }
        const rows = r.data || [];
        const count = $("adminListingsCount");
        if (count) count.textContent = rows.length + (rows.length === 1 ? " item" : " items");
        if (!rows.length) { list.replaceChildren(mk("p", "", "Nothing here.")); return; }
        list.replaceChildren();
        rows.forEach(function (row) {
            const card = mk("div", "pending-service-card oq-lst-card");
            card.append(mk("h3", "", row.title || "Untitled"));
            card.append(mk("p", "", "By " + (row.owner_name || "Member") + (row.extra ? " · " + row.extra : "")));
            card.append(mk("p", "", "Status: " + (row.status || "-") + " · " + new Date(row.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" })));
            const del = mk("button", "btn btn-danger", kind === "booking" ? "Delete request" : "Remove");
            del.type = "button";
            del.addEventListener("click", async function () {
                const reason = typeof askAdminReason === "function"
                    ? await askAdminReason({ title: "Remove this " + kind + "?", message: "\"" + (row.title || "") + "\" will disappear for everyone. This is saved in the audit log.", confirmText: "Remove", danger: true, required: false, quick: ["Breaks the rules", "Duplicate", "Test entry", "Owner asked"] })
                    : (window.confirm("Remove this " + kind + "?") ? "" : null);
                if (reason === null) return;
                del.disabled = true;
                const d = await sb.rpc("admin_remove_listing", { p_kind: kind, p_id: row.id, p_reason: reason || null });
                if (d.error || d.data !== "ok") {
                    toast(d.data === "in_use" ? "It is linked to other records and cannot be removed." : (d.error ? d.error.message : "Could not remove it."));
                    del.disabled = false; return;
                }
                toast("Removed");
                adminLoad();
                if (typeof loadAdminAudit === "function") { try { loadAdminAudit(); } catch (e) { /* fine */ } }
            });
            card.appendChild(del);
            list.appendChild(card);
        });
    }

    document.addEventListener("click", function (e) {
        const a = e.target.closest && e.target.closest('a[href="#adminListings"]');
        if (a) setTimeout(adminLoad, 50);
    });
    window.addEventListener("hashchange", function () { if (location.hash === "#adminListings") adminLoad(); });
    window.OqManage.adminLoad = adminLoad;
})();


/* =====================================================
   OqUsername: every new account gets a unique username
   made from the first and last name, for example
   amos_dawakurwa (a number is added if it is taken).
   ===================================================== */
(function () {
    const RESERVED = ["admin", "administrator", "support", "oqavira", "moderator", "mod", "staff", "help", "official", "system", "root", "superadmin", "security", "team", "null", "undefined"];

    function clean(s) {
        return String(s || "")
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .toLowerCase().replace(/[^a-z0-9]/g, "");
    }

    function base(first, last) {
        let f = clean(first), l = clean(last);
        let b = f && l ? f + "_" + l : (f || l);
        if (b.length > 20) {
            // keep both names readable: shorten the last name first
            const room = Math.max(3, 20 - f.length - 1);
            b = f.length >= 19 ? f.slice(0, 20) : f + "_" + l.slice(0, room);
        }
        b = b.slice(0, 20).replace(/_+$/, "");
        if (b.length < 3) b = (b + "member").slice(0, 10);
        return b;
    }

    async function make(first, last) {
        let b = base(first, last);
        if (RESERVED.indexOf(b) !== -1) b = (b.slice(0, 16) + "_" + Math.floor(100 + Math.random() * 900)).slice(0, 20);
        let taken = new Set();
        try {
            const r = await supabaseClient.from("profiles").select("username").ilike("username", b + "%").limit(200);
            (r.data || []).forEach(function (x) { if (x.username) taken.add(String(x.username).toLowerCase()); });
        } catch (e) { /* the signup check catches a clash later */ }
        if (!taken.has(b)) return b;
        for (let i = 2; i < 1000; i++) {
            const suffix = String(i);
            const cand = b.slice(0, 20 - suffix.length) + suffix;
            if (!taken.has(cand)) return cand;
        }
        return (b.slice(0, 14) + Math.floor(Math.random() * 1e6)).slice(0, 20);
    }

    function wirePreview() {
        const f = document.getElementById("firstName"), l = document.getElementById("lastName");
        const out = document.getElementById("registerUsernamePreview");
        if (!f || !l || !out) return;
        const paint = function () {
            const fv = f.value.trim(), lv = l.value.trim();
            out.textContent = fv && lv ? "@" + base(fv, lv) : "Type your first and last name";
        };
        f.addEventListener("input", paint);
        l.addEventListener("input", paint);
        paint();
    }

    window.OqUsername = { make: make, base: base };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wirePreview);
    else wirePreview();
})();


/* =====================================================
   OqNames: change your username (once every 30 days)
   Needs oqavira-username.sql. The card stays hidden without it.
   OqFindPro: "Can't find a provider? Invite one"
   The customer sends a WhatsApp message (straight to the
   provider's number, or to any contact they pick).
===================================================== */
(function () {
    "use strict";
    const sb = supabaseClient;
    function mk(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
    function toast(m) { if (window.OqTools && window.OqTools.toast) window.OqTools.toast(m); else alert(m); }
    function $(id) { return document.getElementById(id); }
    function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* fine */ } }
    function cleanErr(e) { return String((e && e.message) || "Something went wrong.").replace(/^.*?exception:\s*/i, ""); }

    /* ---------- username card in My Profile ---------- */
    let unameMissing = false;
    function fmtDate(iso) { try { return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }); } catch (e) { return ""; } }

    async function addUsernameCard() {
        const pnl = $("profilePanel");
        if (!pnl || pnl.classList.contains("hidden") || unameMissing || pnl.querySelector(".oq-uname-box")) return;
        let info = null;
        try {
            const r = await sb.rpc("my_username_info");
            if (r.error) { if (/function|schema cache|does not exist/i.test(String(r.error.message))) unameMissing = true; return; }
            info = r.data;
        } catch (e) { return; }
        if (!info || !info.username || pnl.querySelector(".oq-uname-box")) return;

        const box = mk("div", "oq-privacy-box oq-uname-box");
        box.append(mk("h3", "", "🏷️ Your username"));
        const cur = mk("p", "oq-uname-cur", "@" + info.username);
        box.append(cur);
        const note = mk("small", "oq-uname-note");
        box.append(note);
        const holder = mk("div", "oq-uname-form hidden");
        box.append(holder);
        const btn = mk("button", "btn btn-outline btn-full", "Change username"); btn.type = "button";

        function paintNote(i) {
            if (i.can_change) { note.textContent = "You can change it once every 30 days. Your profile link keeps working."; btn.classList.remove("hidden"); }
            else { note.textContent = "You can change it again on " + fmtDate(i.next_change_at) + "."; btn.classList.add("hidden"); }
        }
        paintNote(info);

        btn.addEventListener("click", function () {
            btn.classList.add("hidden"); holder.classList.remove("hidden"); holder.replaceChildren();
            const input = mk("input"); input.type = "text"; input.maxLength = 20; input.placeholder = "new_username";
            input.autocapitalize = "none"; input.autocomplete = "off"; input.spellcheck = false;
            const status = mk("small", "oq-uname-status", "3 to 20 letters, numbers or underscores.");
            const save = mk("button", "btn btn-gold btn-full", "Save username"); save.type = "button"; save.disabled = true;
            const cancel = mk("button", "btn btn-outline btn-full", "Cancel"); cancel.type = "button";
            holder.append(mk("label", "", "New username"), input, status, save, cancel);
            input.focus();
            let timer = null, seq = 0;
            input.addEventListener("input", function () {
                input.value = input.value.toLowerCase().replace(/[^a-z0-9_]/g, "");
                save.disabled = true; clearTimeout(timer);
                const v = input.value;
                if (v.length < 3) { status.className = "oq-uname-status"; status.textContent = "3 to 20 letters, numbers or underscores."; return; }
                if (v === info.username) { status.className = "oq-uname-status bad"; status.textContent = "That is already your username."; return; }
                status.className = "oq-uname-status"; status.textContent = "Checking…";
                const my = ++seq;
                timer = setTimeout(async function () {
                    try {
                        const r = await sb.rpc("username_available", { p_username: v });
                        if (my !== seq) return;
                        if (r.error) throw r.error;
                        if (r.data) { status.className = "oq-uname-status good"; status.textContent = "✓ @" + v + " is available"; save.disabled = false; }
                        else { status.className = "oq-uname-status bad"; status.textContent = "That name is taken or not allowed."; }
                    } catch (e) { if (my === seq) { status.className = "oq-uname-status bad"; status.textContent = "Could not check. Try again."; } }
                }, 350);
            });
            cancel.addEventListener("click", function () { holder.classList.add("hidden"); paintNote(info); });
            save.addEventListener("click", async function () {
                if (!confirm("Change your username to @" + input.value + "? You will not be able to change it again for 30 days.")) return;
                save.disabled = true; save.textContent = "Saving…";
                try {
                    const r = await sb.rpc("change_my_username", { p_username: input.value });
                    if (r.error) throw r.error;
                    info = { username: (r.data && r.data.username) || input.value, can_change: false, next_change_at: new Date(Date.now() + 30 * 864e5).toISOString() };
                    cur.textContent = "@" + info.username;
                    holder.classList.add("hidden"); paintNote(info);
                    toast("Username changed to @" + info.username);
                } catch (e) {
                    save.textContent = "Save username"; save.disabled = false;
                    status.className = "oq-uname-status bad"; status.textContent = cleanErr(e);
                }
            });
        });
        box.append(btn);

        const anchor = pnl.querySelector(".oq-phone-box") || pnl.querySelector(".oq-nset-box") || pnl.querySelector(".oq-push-box");
        if (anchor && anchor.parentNode) anchor.before(box); else pnl.appendChild(box);
    }
    setInterval(addUsernameCard, 2100);

    /* ---------- invite a provider ---------- */
    async function me() {
        try { const r = await sb.auth.getSession(); return (r.data && r.data.session && r.data.session.user) || null; } catch (e) { return null; }
    }
    function siteBase() { return /^https?:$/.test(location.protocol) ? location.origin + "/" : "https://oqavira.com.ng/"; }

    let panel = null;
    function closePanel() { if (panel) { panel.remove(); panel = null; document.body.classList.remove("oq-inv-lock"); } }

    async function openFindPro() {
        const user = await me();
        const link = siteBase() + (user ? "?ref=" + String(user.id).replace(/-/g, "").slice(0, 8) : "");
        closePanel();

        const cat = $("serviceCategoryFilter") && $("serviceCategoryFilter").value;
        const sv = ($("serviceSearch") && $("serviceSearch").value.trim()) || (cat && cat !== "Other" ? cat : "");
        const st = $("locationState") && $("locationState").value;
        const city = ($("locationArea") && $("locationArea").value.trim()) || st || "";

        panel = mk("div", "oq-inv-ov");
        const card = mk("div", "oq-inv-card");
        const head = mk("div", "oq-inv-head");
        const close = mk("button", "oq-inv-close", "✕"); close.type = "button"; close.setAttribute("aria-label", "Close");
        close.addEventListener("click", closePanel);
        head.append(mk("h2", "", "📨 Invite a provider"), close);
        card.append(head, mk("p", "oq-inv-intro", "Know an electrician, plumber or other artisan who is not on OQAVIRA yet? Send them a WhatsApp message with your job. They get your request and a link to join free."));

        function field(label, ph, val, type) {
            const wrap = mk("div", "oq-fp-field");
            const l = mk("label", "", label);
            const i = mk("input", "oq-inv-in"); i.type = type || "text"; i.placeholder = ph; i.value = val || ""; i.maxLength = 60;
            wrap.append(l, i); card.append(wrap); return i;
        }
        const fService = field("What service do you need?", "e.g. Electrician", sv);
        const fCity = field("Where? (area or city)", "e.g. Jos, Barnawa", city);
        const fName = field("Provider's name (optional)", "e.g. Mr Musa", "");
        const fPhone = field("Provider's WhatsApp number (optional)", "e.g. 0803 123 4567", "", "tel");
        fPhone.inputMode = "tel";
        const phoneHint = mk("small", "oq-fp-hint", "With a number, the message goes straight to that provider. Without one, you pick the contact in WhatsApp.");
        card.append(phoneHint);

        const msg = mk("textarea", "oq-inv-msg"); msg.rows = 6; msg.maxLength = 500;
        let dirty = false;
        function build() {
            const name = fName.value.trim(), what = fService.value.trim(), where = fCity.value.trim();
            return "Hello" + (name ? " " + name : "") + "! I need this service: " + (what || "a service provider") +
                (where ? ", in " + where : "") + ". I looked for you on OQAVIRA but could not find you. Please join free so customers like me can find and book you: " + link;
        }
        function sync() {
            if (!dirty) msg.value = build();
            const n = window.oqNormalizePhone ? window.oqNormalizePhone(fPhone.value) : null;
            wa.href = "https://wa.me/" + (n ? n.replace(/\D/g, "") : "") + "?text=" + encodeURIComponent(msg.value);
            wa.textContent = n ? "Send to " + (fName.value.trim() || "provider") + " on WhatsApp" : "Share on WhatsApp";
            phoneHint.classList.toggle("bad", !!fPhone.value.trim() && !n);
            if (fPhone.value.trim() && !n) phoneHint.textContent = "That number does not look right. Use a Nigerian mobile number, like 0803 123 4567.";
            else phoneHint.textContent = "With a number, the message goes straight to that provider. Without one, you pick the contact in WhatsApp.";
        }
        const wa = mk("a", "btn btn-gold btn-full", "Share on WhatsApp"); wa.target = "_blank"; wa.rel = "noopener";
        card.append(mk("strong", "", "Your message (you can edit it)"), msg);
        [fService, fCity, fName, fPhone].forEach(function (i) { i.addEventListener("input", sync); });
        msg.addEventListener("input", function () { dirty = true; sync(); });
        wa.addEventListener("click", function (e) {
            if (fPhone.value.trim() && !(window.oqNormalizePhone && window.oqNormalizePhone(fPhone.value))) { e.preventDefault(); toast("Check the provider's number first."); return; }
            lsSet("oqInvited", "1");
        });
        const copy = mk("button", "btn btn-outline btn-full", "Copy message"); copy.type = "button";
        copy.addEventListener("click", async function () {
            try { await navigator.clipboard.writeText(msg.value); toast("Copied. Paste it anywhere."); } catch (e) { msg.select(); toast("Press and hold to copy."); }
        });
        const rows = mk("div", "oq-inv-actions"); rows.append(wa, copy);
        card.append(rows, mk("p", "oq-inv-small", "Only message people you know or who offered their services. OQAVIRA never sends messages for you."));
        panel.appendChild(card);
        panel.addEventListener("click", function (e) { if (e.target === panel) closePanel(); });
        document.body.appendChild(panel); document.body.classList.add("oq-inv-lock");
        sync();
    }

    document.addEventListener("click", function (e) {
        const t = e.target && e.target.closest && e.target.closest("[data-find-provider]");
        if (t) { e.preventDefault(); openFindPro(); }
    });
    window.OqFindPro = { open: openFindPro };
})();
