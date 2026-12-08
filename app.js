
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
        .select("first_name, last_name, avatar_url")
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

    if (publicWebsite) {
        publicWebsite.classList.add("hidden");
    }

    if (dashboard) {
        dashboard.classList.remove("hidden");
    }

    let firstName =
        user.user_metadata?.first_name || "User";

    let avatarUrl = null;

    try {

        const profile = await loadUserProfile(user);

        if (profile) {

            firstName =
                profile.first_name || firstName;

            avatarUrl =
                profile.avatar_url || null;

        }

    } catch (error) {

        console.error("Dashboard profile error:", error);

    }

    updateDashboardProfile(firstName, avatarUrl);

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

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

        if (uploadError) throw uploadError;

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


// SHOW ADMIN MESSAGES
function showAdminMessage(message, isError = false) {
    if (!adminMessage) return;

    adminMessage.textContent = message;
    adminMessage.style.color = isError ? "#dc2626" : "#0b2f5f";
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
            card.className = "admin-stat-card";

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

card.append(
    applicant,
    category,
    experience,
    area,
    skills,
    bio,
    certificateBtn,
    identityBtn,
    approveBtn,
    rejectBtn
);

            pendingProviderApplicationsList.appendChild(card);

        });
        
        

} catch (error) {

    console.error(
        "Provider applications loading error:",
        JSON.stringify(error, null, 2)
    );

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
}

    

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

        reject.addEventListener("click", () => {
            if (confirm("Are you sure you want to reject this job?")) {
                updateJobStatus(job.id, "rejected");
            }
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
});




/* =========================================
   OQAVIRA SERVICE PROVIDER DASHBOARD
========================================= */

// OPEN SERVICE PROVIDER DASHBOARD

    
    // OPEN SERVICE PROVIDER DASHBOARD
async function openProviderDashboard() {

    const providerDashboard =
        document.getElementById("providerDashboard");

    if (!providerDashboard) {
        console.error("Provider dashboard not found.");
        return;
    }
    
    
    // BACK TO MAIN USER DASHBOARD

const providerBackToDashboard =
    document.getElementById("providerBackToDashboard");

providerBackToDashboard?.addEventListener("click", function() {

    // Hide provider dashboard
    document.getElementById("providerDashboard")
        ?.classList.add("hidden");

    // Hide verification section if open
    document.getElementById("providerVerificationSection")
        ?.classList.add("hidden");

    // Restore main user dashboard
    document.querySelector(".dashboard-grid")
        ?.classList.remove("hidden");

    document.querySelector(".dashboard-welcome")
        ?.classList.remove("hidden");

    // Return to top
    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});
    
    
    
    

    // HIDE MAIN DASHBOARD
    if (dashboardGrid) {
        dashboardGrid.classList.add("hidden");
    }

    if (dashboardWelcome) {
        dashboardWelcome.classList.add("hidden");
    }

    // HIDE SERVICES MARKETPLACE
    if (servicesMarketplace) {
        servicesMarketplace.classList.add("hidden");
    }

    // HIDE ADMIN DASHBOARD
    if (adminDashboard) {
        adminDashboard.classList.add("hidden");
    }

    // SHOW PROVIDER DASHBOARD
    providerDashboard.classList.remove("hidden");

    // LOAD PROVIDER BOOKINGS
    await loadProviderBookings();

}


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

            const confirmed = window.confirm(
                "Reject this service? It will be made inactive and hidden from the marketplace."
            );

            if (!confirmed) return;

            await updateServiceApproval(service.id, false, approveButton, rejectButton);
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
        

    } catch (error) {

        console.error("Service approval error:", error);

        showAdminMessage(
            error.message || "Unable to update this service.",
            true
        );

        approveButton.disabled = false;
        rejectButton.disabled = false;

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
    keyVersion = 1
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

    await window.oqaviraUploadEncryptedRecoveryBackup();

    console.log(
        "Received conversation key backed up locally and in the cloud."
    );

} catch (backupError) {
    console.error(
        "Received conversation key backup/sync failed:",
        backupError.message
    );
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
 







window.oqaviraGetConversationKey = async function (conversationId) {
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

        if (error) throw error;

        if (!packages || packages.length === 0) {
            throw new Error(
                "No encryption key found for this device."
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
        keyRow.key_version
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

    openRecoverySetupBtn.addEventListener("click", function () {

        recoveryPhrasePanel.classList.toggle("hidden");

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
{{{}}}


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
            const position = Math.floor(Math.random() * 24);

            if (!recoveryVerificationPositions.includes(position)) {
                recoveryVerificationPositions.push(position);
            }
        }

        recoveryVerificationPositions.sort((a, b) => a - b);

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

    verifyRecoveryPhraseBtn.addEventListener("click", function () {

        if (!oqaviraCurrentRecoveryPhrase) return;

        const words = oqaviraCurrentRecoveryPhrase.split(" ");

        const correct = recoveryVerificationPositions.every(function (position) {

            const input =
                document.getElementById("recoveryAnswer" + position);

            return input &&
                input.value.trim().toLowerCase() === words[position];
        });

if (correct) {
    recoveryPhraseVerified = true;
    continueRecoveryBtn.disabled = false;

    recoveryVerificationStatus.textContent =
        "Phrase verified successfully on this device.";
    recoveryVerificationStatus.style.color = "green";

} else {
    recoveryPhraseVerified = false;
    continueRecoveryBtn.disabled = true;

    recoveryVerificationStatus.textContent =
        "One or more words are incorrect. Please try again.";
    recoveryVerificationStatus.style.color = "red";
}

 });
}