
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
    newPasswordCard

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
        newPasswordCard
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
                const username =
    getElement("registerUsername")?.value.trim().toLowerCase();

            const lastName =
                getElement("lastName")?.value.trim();

            const email =
                getElement("registerEmail")?.value.trim();

            const password =
                getElement("registerPassword")?.value;
                
                
       const confirmPassword =
    getElement("registerConfirmPassword")?.value;         
                
                    
                                

            const agreeTerms =
                getElement("agreeTerms")?.checked;

            // VALIDATE REQUIRED FIELDS
            if (!firstName || !lastName || !username || !email || !password) {

                showMessage(
                    "Please complete all required fields.",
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

                // CREATE SUPABASE ACCOUNT
                const { data, error } =
                    await supabaseClient.auth.signUp({

                        email: email,

                        password: password,



options: {
    emailRedirectTo: "https://oqavira.netlify.app",

    data: {
        first_name: firstName,
        last_name: lastName,
        username: username,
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

                    showMessage(
                        "Registration successful! Check your email to verify your account before logging in."
                    );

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
    
    
    let attachmentMessage = null;

try {
    const parsed = JSON.parse(plainText);

    if (parsed.oqavira_attachment === 1) {
        attachmentMessage = parsed;
    }
} catch (error) {
    // This is a normal text message.
}

if (attachmentMessage) {
    const attachment = attachmentMessage.attachment;

    const fileButton = document.createElement("button");
    fileButton.type = "button";
    fileButton.textContent = "📎 " + attachment.name;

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

if (attachment.type.startsWith("image/")) {
    const preview = document.createElement("img");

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
        const conversationKey =
            await window.oqaviraGetConversationKey(
                conversationId
            );

        // Load existing encrypted messages.
        const { data: messages, error } =
            await supabaseClient
                .from("messages")
                .select("*")
                .eq("conversation_id", conversationId)
                .is("deleted_at", null)
                .order("created_at", { ascending: true });

        if (error) throw error;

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

    } catch (error) {
        console.error(
            "Message history loading failed:",
            error
        );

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
    header.append(backButton, profile);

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
        const { data: authData, error: authError } =
            await supabaseClient.auth.getUser();

        if (authError) throw authError;

        const user = authData.user;

        if (!user) {
            throw new Error("Please log in again.");
        }

        let conversationKey;

        try {
            conversationKey =
                await window.oqaviraGetConversationKey(
                    conversationId
                );

        } catch (keyError) {
            if (
                !keyError.message.includes(
                    "No encryption key found"
                )
            ) {
                throw keyError;
            }

            securityStatus.textContent =
                "Creating secure conversation key...";

            const result =
                await window.oqaviraCreateAndDistributeConversationKey(
                    conversationId,
                    recipientUserId
                );

            conversationKey = result.key;
        }



        securityStatus.textContent = "Encrypting message...";
        
let contentToEncrypt = messageText;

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
        caption: messageText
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
  
    
    

               
                input.value = "";
                input.style.height = "auto";
input.style.overflowY = "hidden";
emojiTray.hidden = true;
        securityStatus.textContent =
            "Encrypted message sent successfully.";

input.style.height = "auto";
input.style.overflowY = "hidden";
    } catch (error) {
        console.error("Message sending failed:", error);

        securityStatus.textContent =
            "Message not sent: " + error.message;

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
       
})
// SHOW NEAREST PROVIDERS FIRST
if (locationSearchMode === "nearby") {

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

if (distanceInfo) {
    card.appendChild(distanceInfo);
}

card.append(
    price,
    requestButton
);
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
        newStatus === "accepted"
            ? "Accept this booking request?"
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

        const { data, error } = await supabaseClient
            .from("service_bookings")
            .update({ status: newStatus })
            .eq("id", bookingId)
            .eq("provider_id", user.id)
            .eq("status", "pending")
            .select("id");

        if (error) throw error;

        if (!data || data.length === 0) {
            throw new Error("Booking could not be updated.");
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
        "application/pdf"
    ];

    if (!allowedTypes.includes(file.type)) {
        throw new Error("Only JPG, PNG, WEBP and PDF files are allowed.");
    }

    if (file.size > 20 * 1024 * 1024) {
        throw new Error("File must not exceed 20 MB.");
    }

    // Create a unique AES-GCM initialization vector.
    const iv = crypto.getRandomValues(new Uint8Array(12));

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
async function (conversationId, recipientUserId) {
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
        
        if (!recipientDevices.length) {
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

        const supportEmail = "oqavira.support@gmail.com";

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

const termsCard = supportCards[4];
const privacyCard = supportCards[5];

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
   types: post | comment | service | job | business | user                */
function makeReportButton(type, id, ownerId) {
    const btn = admEl("button", "adm-report-btn", "Report");
    btn.type = "button";
    btn.addEventListener("click", async event => {
        event.stopPropagation();

        const { data: sess } = await supabaseClient.auth.getUser();
        const me = sess && sess.user;
        if (!me) { alert("Please sign in to report."); return; }

        const reasons = ["spam", "scam or fraud", "inappropriate", "harassment", "fake listing", "other"];
        const picked = prompt(
            "Why are you reporting this?\n" +
            reasons.map((v, i) => (i + 1) + ". " + v).join("\n") +
            "\n\nType a number (1-6):"
        );
        const reason = reasons[Number(picked) - 1];
        if (!reason) return;

        const row = { reporter_id: me.id, content_type: type, reason: reason, status: "open" };
        if (type === "user") {
            row.reported_user_id = id;
        } else {
            row.content_id = id;
            if (ownerId) row.reported_user_id = ownerId;
        }
        
        
         btn.disabled = true;
        const { error } = await supabaseClient.from("platform_reports").insert(row);
        if (error) {
            console.error("Report error:", error);
            btn.disabled = false;
            if (error.code === "23505") {
                btn.textContent = "Reported";
                btn.disabled = true;
                return;
            }
            alert(error.code === "23514"
                ? "Reporting this kind of item is not switched on yet."
                : "Could not send the report. Please try again.");
            return;
        }
        btn.textContent = "Reported";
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







