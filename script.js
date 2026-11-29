document.addEventListener("DOMContentLoaded", () => {
    document.body.classList.add("loaded");

    // Données partagées représentant datardv (statuts + messages visibles côté visiteur)
    const DATARDV_STORAGE_KEY = "tjm_datardv_json_v1";
    const ACCOUNTS_STORAGE_KEY = "tjm_staff_accounts_v1";
    const SESSION_STORAGE_KEY = "tjm_staff_session_v1";

    const DEFAULT_ACCOUNTS = [
        {
            username: "admin",
            password: "admin2026",
            role: "admin"
        },
        {
            username: "greffe",
            password: "justice2026",
            role: "staff"
        }
    ];

    const STATUS_OPTIONS = [
        "En attente",
        "Accepté",
        "Refusé"
    ];

    // Navigation
    const navLinks = document.querySelectorAll(".nav-link[data-section-target]");
    const sections = {
        accueil: document.getElementById("section-accueil"),
        contacter: document.getElementById("section-contacter"),
        "mes-demarches": document.getElementById("section-mes-demarches"),
        personnel: document.getElementById("section-personnel")
    };

    // Formulaire RDV
    const rdvForm = document.getElementById("rdvForm");
    const formFeedback = document.getElementById("formFeedback");

    // Mes démarches (visiteur)
    const suiviSearch = document.getElementById("suiviSearch");
    const suiviResetBtn = document.getElementById("suiviResetBtn");
    const visitorDemarchesList = document.getElementById("visitorDemarchesList");

    // Espace personnel & admin
    const staffLoginPanel = document.getElementById("staffLoginPanel");
    const staffDashboardPanel = document.getElementById("staffDashboardPanel");
    const staffLoginForm = document.getElementById("staffLoginForm");
    const staffLogoutBtn = document.getElementById("staffLogoutBtn");
    const loginFeedback = document.getElementById("loginFeedback");

    const currentUserName = document.getElementById("currentUserName");
    const currentUserRoleBadge = document.getElementById("currentUserRoleBadge");
    const adminAccessPanel = document.getElementById("adminAccessPanel");
    const createUserForm = document.getElementById("createUserForm");
    const createUserFeedback = document.getElementById("createUserFeedback");
    const accountsList = document.getElementById("accountsList");
    const staffDemarchesList = document.getElementById("staffDemarchesList");

    function revealVisibleSectionElements() {
        const activeSection = document.querySelector(".page-section.active");
        if (!activeSection) return;

        const cards = activeSection.querySelectorAll("[data-reveal]");
        cards.forEach((el, index) => {
            el.classList.remove("is-visible");
            setTimeout(() => {
                el.classList.add("is-visible");
            }, 45 * index);
        });
    }

    function setActiveSection(targetName) {
        const validTarget = sections[targetName] ? targetName : "accueil";

        Object.entries(sections).forEach(([name, sectionEl]) => {
            if (!sectionEl) return;
            sectionEl.classList.toggle("active", name === validTarget);
        });

        navLinks.forEach((link) => {
            const isMatch = link.dataset.sectionTarget === validTarget;
            link.classList.toggle("active", isMatch);
            if (isMatch) {
                link.setAttribute("aria-current", "page");
            } else {
                link.removeAttribute("aria-current");
            }
        });

        revealVisibleSectionElements();
    }

    navLinks.forEach((link) => {
        link.addEventListener("click", (event) => {
            event.preventDefault();
            const target = link.dataset.sectionTarget;
            setActiveSection(target);
            history.replaceState(null, "", `#${target}`);
        });
    });

    document.querySelectorAll("[data-go-section]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const target = btn.dataset.goSection;
            setActiveSection(target);
            history.replaceState(null, "", `#${target}`);
        });
    });

    const validHashes = ["accueil", "contacter", "mes-demarches", "personnel"];
    const initialHash = window.location.hash.replace("#", "");
    setActiveSection(validHashes.includes(initialHash) ? initialHash : "accueil");

    // Chargement / sauvegarde datardv
    function loadDatardv() {
        try {
            const raw = localStorage.getItem(DATARDV_STORAGE_KEY);
            if (!raw) return [];
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    function saveDatardv(list) {
        localStorage.setItem(DATARDV_STORAGE_KEY, JSON.stringify(list));
    }

    // Chargement / sauvegarde comptes personnel & admin
    function loadAccounts() {
        try {
            const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
            if (!raw) {
                localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(DEFAULT_ACCOUNTS));
                return [...DEFAULT_ACCOUNTS];
            }
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed) || parsed.length === 0) {
                return [...DEFAULT_ACCOUNTS];
            }
            return parsed;
        } catch {
            return [...DEFAULT_ACCOUNTS];
        }
    }

    function saveAccounts(list) {
        localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(list));
    }

    function loadSession() {
        try {
            const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
            if (!raw) return null;
            return JSON.parse(raw);
        } catch {
            return null;
        }
    }

    function saveSession(userObj) {
        if (!userObj) {
            sessionStorage.removeItem(SESSION_STORAGE_KEY);
        } else {
            sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(userObj));
        }
    }

    let datardv = loadDatardv();
    let accounts = loadAccounts();
    let currentSession = loadSession();

    function escapeHtml(value) {
        const div = document.createElement("div");
        div.textContent = value ?? "";
        return div.innerHTML;
    }

    function getStatusBadgeClass(statut) {
        if (statut === "Accepté") return "status-badge status-accepte";
        if (statut === "Refusé") return "status-badge status-refuse";
        return "status-badge status-en-attente";
    }

    function setFeedback(element, message, type) {
        if (!element) return;
        element.textContent = message;
        element.className = "form-feedback";
        if (message && type) {
            element.classList.add(type);
        }
    }

    // Rendu côté visiteur : Mes démarches
    function renderVisitorDemarches() {
        if (!visitorDemarchesList) return;

        const query = String(suiviSearch?.value || "").trim().toLowerCase();
        const filtered = datardv
            .slice()
            .reverse()
            .filter((item) => {
                if (!query) return true;
                const haystack = [
                    item.id,
                    item.nom,
                    item.prenom,
                    item.pseudoDiscord,
                    item.service,
                    item.statut,
                    item.messageVisiteur
                ]
                    .join(" ")
                    .toLowerCase();
                return haystack.includes(query);
            });

        if (filtered.length === 0) {
            visitorDemarchesList.innerHTML = '<p class="empty-state">Aucune démarche trouvée pour le moment.</p>';
            return;
        }

        visitorDemarchesList.innerHTML = filtered
            .map((item) => {
                const statut = item.statut || "En attente";
                const messageBox = item.messageVisiteur
                    ? `<div class="visitor-message-box">
                           <strong>Message du service</strong>
                           <span>${escapeHtml(item.messageVisiteur)}</span>
                       </div>`
                    : "";

                return `
                    <article class="demarche-card">
                        <div class="demarche-top">
                            <div class="demarche-main">
                                <span class="demarche-id">${escapeHtml(item.id)}</span>
                                <div class="demarche-title">${escapeHtml(item.service)} — ${escapeHtml(item.prenom)} ${escapeHtml(item.nom)}</div>
                                <div class="demarche-meta">Date souhaitée : ${escapeHtml(item.dateRdv)} • Discord : ${escapeHtml(item.pseudoDiscord)}</div>
                                <p class="demarche-motif">${escapeHtml(item.motif)}</p>
                            </div>
                            <span class="${getStatusBadgeClass(statut)}">${escapeHtml(statut)}</span>
                        </div>
                        ${messageBox}
                    </article>
                `;
            })
            .join("");
    }

    // Rendu liste des comptes (visible pour l'administrateur)
    function renderAccountsList() {
        if (!accountsList) return;

        accountsList.innerHTML = accounts
            .map((acc) => {
                const isAdmin = acc.role === "admin";
                return `
                    <div class="account-pill ${isAdmin ? "is-admin" : ""}">
                        <strong>${escapeHtml(acc.username)}</strong>
                        <span>(${isAdmin ? "Administrateur" : "Personnel"})</span>
                    </div>
                `;
            })
            .join("");
    }

    // Rendu côté personnel / admin : traitement des demandes
    function renderStaffDemarches() {
        if (!staffDemarchesList) return;

        const ordered = datardv.slice().reverse();

        if (ordered.length === 0) {
            staffDemarchesList.innerHTML = '<p class="empty-state">Aucune demande enregistrée pour le moment.</p>';
            return;
        }

        staffDemarchesList.innerHTML = ordered
            .map((item) => {
                const currentStatus = item.statut || "En attente";
                const currentMessage = item.messageVisiteur || "";
                const optionsHtml = STATUS_OPTIONS.map((opt) => {
                    const selected = opt === currentStatus ? " selected" : "";
                    return `<option value="${escapeHtml(opt)}"${selected}>${escapeHtml(opt)}</option>`;
                }).join("");

                return `
                    <article class="demarche-card" data-rdv-id="${escapeHtml(item.id)}">
                        <div class="demarche-top">
                            <div class="demarche-main">
                                <span class="demarche-id">${escapeHtml(item.id)}</span>
                                <div class="demarche-title">${escapeHtml(item.prenom)} ${escapeHtml(item.nom)} — ${escapeHtml(item.service)}</div>
                                <div class="demarche-meta">Date souhaitée : ${escapeHtml(item.dateRdv)} • Discord : ${escapeHtml(item.pseudoDiscord)}${item.telephone ? ` • Tél : ${escapeHtml(item.telephone)}` : ""}</div>
                                <p class="demarche-motif">${escapeHtml(item.motif)}</p>
                            </div>
                            <span class="${getStatusBadgeClass(currentStatus)}">${escapeHtml(currentStatus)}</span>
                        </div>

                        <form class="staff-decision-form" data-decision-form="${escapeHtml(item.id)}">
                            <div class="form-group">
                                <label for="status-${escapeHtml(item.id)}">Statut de la démarche</label>
                                <select id="status-${escapeHtml(item.id)}" name="statut" class="staff-status-select">
                                    ${optionsHtml}
                                </select>
                            </div>

                            <div class="form-group">
                                <label for="msg-${escapeHtml(item.id)}">Message visible pour le visiteur</label>
                                <input
                                    type="text"
                                    id="msg-${escapeHtml(item.id)}"
                                    name="messageVisiteur"
                                    class="staff-message-input"
                                    value="${escapeHtml(currentMessage)}"
                                    placeholder="Ex. Rendez-vous validé au guichet B, merci d'arriver 10 min avant..."
                                >
                            </div>

                            <button type="submit" class="btn btn-primary">Enregistrer</button>
                        </form>
                    </article>
                `;
            })
            .join("");
    }

    function updateDemarcheDecision(id, newStatus, messageVisiteur) {
        if (!STATUS_OPTIONS.includes(newStatus)) return;

        datardv = datardv.map((item) => {
            if (item.id !== id) return item;
            return {
                ...item,
                statut: newStatus,
                messageVisiteur: messageVisiteur.trim(),
                updatedAt: new Date().toISOString(),
                updatedBy: currentSession?.username || "personnel"
            };
        });

        saveDatardv(datardv);
        renderVisitorDemarches();
        renderStaffDemarches();
    }

    function syncStaffUI() {
        const isLoggedIn = Boolean(currentSession && currentSession.username);

        if (staffLoginPanel && staffDashboardPanel) {
            staffLoginPanel.classList.toggle("hidden", isLoggedIn);
            staffDashboardPanel.classList.toggle("hidden", !isLoggedIn);
        }

        if (isLoggedIn) {
            const isAdmin = currentSession.role === "admin";
            if (currentUserName) {
                currentUserName.textContent = currentSession.username;
            }
            if (currentUserRoleBadge) {
                currentUserRoleBadge.textContent = isAdmin ? "ADMINISTRATEUR" : "PERSONNEL";
                currentUserRoleBadge.classList.toggle("is-admin", isAdmin);
            }
            if (adminAccessPanel) {
                adminAccessPanel.classList.toggle("hidden", !isAdmin);
            }
            if (isAdmin) {
                renderAccountsList();
            }
            renderStaffDemarches();
        }

        revealVisibleSectionElements();
    }

    // Soumission formulaire RDV visiteur
    if (rdvForm) {
        rdvForm.addEventListener("submit", (event) => {
            event.preventDefault();

            const formData = new FormData(rdvForm);
            const nom = String(formData.get("nom") || "").trim();
            const prenom = String(formData.get("prenom") || "").trim();
            const pseudoDiscord = String(formData.get("pseudoDiscord") || "").trim();
            const telephone = String(formData.get("telephone") || "").trim();
            const service = String(formData.get("service") || "").trim();
            const dateRdv = String(formData.get("dateRdv") || "").trim();
            const motif = String(formData.get("motif") || "").trim();

            if (!nom || !prenom || !pseudoDiscord || !service || !dateRdv || !motif) {
                setFeedback(formFeedback, "Veuillez renseigner tous les champs obligatoires.", "error");
                return;
            }

            const newDemarche = {
                id: `RDV-${Date.now()}`,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                nom,
                prenom,
                pseudoDiscord,
                telephone,
                service,
                dateRdv,
                motif,
                statut: "En attente",
                messageVisiteur: ""
            };

            datardv = [...datardv, newDemarche];
            saveDatardv(datardv);
            renderVisitorDemarches();
            renderStaffDemarches();

            rdvForm.reset();
            setFeedback(
                formFeedback,
                `Demande enregistrée (Réf. ${newDemarche.id}). Vous pouvez suivre son statut dans "Mes démarches".`,
                "success"
            );
        });
    }

    // Recherche Mes démarches
    if (suiviSearch) {
        suiviSearch.addEventListener("input", renderVisitorDemarches);
    }

    if (suiviResetBtn && suiviSearch) {
        suiviResetBtn.addEventListener("click", () => {
            suiviSearch.value = "";
            renderVisitorDemarches();
        });
    }

    // Connexion personnel / administrateur
    if (staffLoginForm) {
        staffLoginForm.addEventListener("submit", (event) => {
            event.preventDefault();
            const formData = new FormData(staffLoginForm);
            const username = String(formData.get("username") || "").trim();
            const password = String(formData.get("password") || "");

            const matchedAccount = accounts.find(
                (acc) => acc.username === username && acc.password === password
            );

            if (matchedAccount) {
                setFeedback(loginFeedback, "", "");
                staffLoginForm.reset();
                currentSession = {
                    username: matchedAccount.username,
                    role: matchedAccount.role
                };
                saveSession(currentSession);
                syncStaffUI();
            } else {
                setFeedback(loginFeedback, "Identifiant ou mot de passe incorrect.", "error");
            }
        });
    }

    if (staffLogoutBtn) {
        staffLogoutBtn.addEventListener("click", () => {
            currentSession = null;
            saveSession(null);
            syncStaffUI();
        });
    }

    // Création d'accès par l'administrateur
    if (createUserForm) {
        createUserForm.addEventListener("submit", (event) => {
            event.preventDefault();

            if (!currentSession || currentSession.role !== "admin") {
                setFeedback(createUserFeedback, "Action réservée aux administrateurs.", "error");
                return;
            }

            const formData = new FormData(createUserForm);
            const newUsername = String(formData.get("newUserLogin") || "").trim();
            const newPassword = String(formData.get("newUserPassword") || "");
            const newRole = String(formData.get("newUserRole") || "staff");

            if (!newUsername || newPassword.length < 6) {
                setFeedback(
                    createUserFeedback,
                    "Veuillez saisir un identifiant et un mot de passe d'au moins 6 caractères.",
                    "error"
                );
                return;
            }

            const exists = accounts.some(
                (acc) => acc.username.toLowerCase() === newUsername.toLowerCase()
            );
            if (exists) {
                setFeedback(createUserFeedback, "Cet identifiant existe déjà.", "error");
                return;
            }

            const validRole = newRole === "admin" ? "admin" : "staff";
            accounts = [
                ...accounts,
                {
                    username: newUsername,
                    password: newPassword,
                    role: validRole
                }
            ];
            saveAccounts(accounts);
            renderAccountsList();
            createUserForm.reset();

            setFeedback(
                createUserFeedback,
                `Accès créé pour "${newUsername}" (${validRole === "admin" ? "Administrateur" : "Personnel"}).`,
                "success"
            );
        });
    }

    // Mise à jour du statut + message visiteur
    if (staffDemarchesList) {
        staffDemarchesList.addEventListener("submit", (event) => {
            const form = event.target.closest("[data-decision-form]");
            if (!form) return;
            event.preventDefault();

            const rdvId = form.dataset.decisionForm;
            const statusSelect = form.querySelector(".staff-status-select");
            const msgInput = form.querySelector(".staff-message-input");

            updateDemarcheDecision(
                rdvId,
                statusSelect ? statusSelect.value : "En attente",
                msgInput ? msgInput.value : ""
            );
        });
    }

    renderVisitorDemarches();
    syncStaffUI();
});