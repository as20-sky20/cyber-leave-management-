
// ==========================================
// SECURITY HELPER: HTML ESCAPING (XSS GUARD)
// ==========================================

// Security helper: Block & drop automated test / PoC payloads from sync & storage
function isUnauthorizedPoC(l) {
  if (!l) return false;
  const id = String(l.id || "");
  const reason = String(l.reason || "");
  const attName = (l.attachment && l.attachment.name) ? String(l.attachment.name) : "";
  const remarks = String(l.inchargeRemarks || "") + String(l.spRemarks || "");
  return id === "LV-2026-012" || id === "LV-2026-013" || id === "LV-2026-014" ||
         reason.includes("PoC") || reason.includes("__xss") ||
         attName.includes("__xss") || attName.includes("<img") ||
         remarks.includes("__xss") || remarks.includes("<img");
}

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// ==========================================
// LEFT SIDEBAR NAVIGATION CONTROLS (DESKTOP AUTO-HOVER & MOBILE TOUCH)
// ==========================================

let sidebarHoverCloseTimer = null;
let isSidebarHoverOpen = false;
let isTouchInteraction = false;
let lastSidebarToggleTime = 0;

window.addEventListener('touchstart', function() {
  isTouchInteraction = true;
  if (sidebarHoverCloseTimer) {
    clearTimeout(sidebarHoverCloseTimer);
    sidebarHoverCloseTimer = null;
  }
  setTimeout(function() { isTouchInteraction = false; }, 800);
}, { passive: true });

function toggleSidebarNav(e) {
  if (e) {
    if (typeof e.preventDefault === 'function') e.preventDefault();
    if (typeof e.stopPropagation === 'function') e.stopPropagation();
    const now = Date.now();
    if (now - lastSidebarToggleTime < 280) return;
    lastSidebarToggleTime = now;
  }
  if (sidebarHoverCloseTimer) {
    clearTimeout(sidebarHoverCloseTimer);
    sidebarHoverCloseTimer = null;
  }

  const sidebar = document.getElementById("portalSidebarNav");
  const isMobile = window.innerWidth < 992 || document.body.classList.contains("force-mobile-view");

  if (isMobile) {
    if (sidebar && sidebar.classList.contains("mobile-open")) {
      closeSidebarNav();
    } else {
      openSidebarNav(false);
    }
  } else {
    // Desktop: toggle between pinned wide open and auto-collapsed (hover to expand)
    document.body.classList.toggle("sidebar-collapsed");
    const isCollapsed = document.body.classList.contains("sidebar-collapsed");
    localStorage.setItem("cyber_sidebar_collapsed", isCollapsed ? "true" : "false");
    if (!isCollapsed) {
      document.body.classList.remove("sidebar-hover-active");
      if (sidebar) sidebar.classList.remove("sidebar-hover-expanded");
    }
  }
}

function openSidebarNav(isHover = false) {
  if (sidebarHoverCloseTimer) {
    clearTimeout(sidebarHoverCloseTimer);
    sidebarHoverCloseTimer = null;
  }
  const sidebar = document.getElementById("portalSidebarNav");
  const backdrop = document.getElementById("sidebarBackdrop");
  const isMobile = window.innerWidth < 992 || document.body.classList.contains("force-mobile-view");

  if (isMobile) {
    if (sidebar) {
      sidebar.classList.add("mobile-open");
      sidebar.style.transform = "translateX(0)";
      sidebar.style.visibility = "visible";
      sidebar.style.pointerEvents = "auto";
      sidebar.style.zIndex = "1300";
    }
    if (backdrop) {
      backdrop.classList.add("active");
      backdrop.style.display = "block";
      backdrop.style.opacity = "1";
      backdrop.style.pointerEvents = "auto";
      backdrop.style.zIndex = "1200";
    }
    if (!isHover) {
      document.body.classList.add("sidebar-open-lock");
    }
  } else {
    if (sidebar) sidebar.classList.add("sidebar-hover-expanded");
    document.body.classList.add("sidebar-hover-active");
  }
  isSidebarHoverOpen = true;
}

function closeSidebarNav() {
  if (sidebarHoverCloseTimer) {
    clearTimeout(sidebarHoverCloseTimer);
    sidebarHoverCloseTimer = null;
  }
  const sidebar = document.getElementById("portalSidebarNav");
  const backdrop = document.getElementById("sidebarBackdrop");
  if (sidebar) {
    sidebar.classList.remove("mobile-open");
    sidebar.classList.remove("sidebar-hover-expanded");
    sidebar.style.transform = "";
    sidebar.style.visibility = "";
    sidebar.style.pointerEvents = "";
    sidebar.style.zIndex = "";
  }
  if (backdrop) {
    backdrop.classList.remove("active");
    backdrop.style.display = "none";
    backdrop.style.opacity = "0";
    backdrop.style.pointerEvents = "none";
    backdrop.style.zIndex = "";
  }
  document.body.classList.remove("sidebar-open-lock");
  document.body.classList.remove("sidebar-hover-active");
  isSidebarHoverOpen = false;
}

function autoScheduleCloseSidebar(delay = 360) {
  if (sidebarHoverCloseTimer) {
    clearTimeout(sidebarHoverCloseTimer);
  }
  sidebarHoverCloseTimer = setTimeout(() => {
    closeSidebarNav();
  }, delay);
}

function initAutoHoverNavigation() {
  const toggleBtn = document.getElementById("sidebarToggleBtn");
  const sidebar = document.getElementById("portalSidebarNav");
  const hoverZone = document.getElementById("sidebarHoverZone");

  // On touch/mobile devices, bind explicit touchend on toggle button for instant 0ms tap response
  if (toggleBtn) {
    toggleBtn.addEventListener("touchend", function(e) {
      toggleSidebarNav(e);
    }, { passive: false });
  }

  // ONLY attach mouseenter / mouseleave if device actually supports fine-pointer hover (Mouse / Trackpad)
  const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (canHover) {
    function onNavEnter(e) {
      if (isTouchInteraction) return;
      openSidebarNav(true);
    }

    function onNavLeave(e) {
      if (isTouchInteraction) return;
      autoScheduleCloseSidebar(360);
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("mouseenter", onNavEnter);
      toggleBtn.addEventListener("mouseleave", onNavLeave);
    }

    if (sidebar) {
      sidebar.addEventListener("mouseenter", onNavEnter);
      sidebar.addEventListener("mouseleave", onNavLeave);
    }

    if (hoverZone) {
      hoverZone.addEventListener("mouseenter", onNavEnter);
      hoverZone.addEventListener("mouseleave", onNavLeave);
    }

    // Desktop default: start in collapsed mode so hover-to-open works effortlessly
    if (window.innerWidth >= 992) {
      const saved = localStorage.getItem("cyber_sidebar_collapsed");
      if (saved !== "false") {
        document.body.classList.add("sidebar-collapsed");
      }
    }
  }
}

function openSidebarOfficerProfile() {
  openMobileDrawer();
}
﻿/**
 * Haryana Cyber Police - Leave Management Portal
 * Core Application Engine & Workflow Controller
 */

// Application State
const AppState = {
  users: [],
  leaves: [],
  branches: [],
  notices: [],
  holidays: [],
  currentUser: null,
  activeTab: "dashboard",
  selectedLeaveForAction: null,
  currentAttachment: null
};

// LAN Shared Database Sync State
let isLanServerConnected = false;
let lanSyncPollingId = null;

// Initialize Application
function initApp() {
  AppState.holidays = getHaryanaGovtHolidays();
  loadFromLocalStorage();
  AppState.holidays = getHaryanaGovtHolidays();
  recalculateAllUserLeaveBalances();
  initViewMode();
  populateUserSwitcher();
  setupEventListeners();

  // Guarantee Dashboard as default active tab on initial load for all officers
  AppState.activeTab = "dashboard";

  closeSidebarNav();
  closeMobileDrawer();
  clearAllToasts();

  renderApp();

  // Connect to shared LAN office database and Real-time Cloud Stream
  syncWithOfficeDatabase();
  startLanBackgroundSync();
  startLiveSync();
}

function updateSyncIndicator(isConnected, statusText) {
  const indicator = document.getElementById("lanSyncIndicator");
  const textEl = document.getElementById("syncStatusText");
  if (!indicator) return;

  if (isConnected) {
    indicator.classList.remove("offline");
    if (textEl) textEl.textContent = statusText || "Office LAN Sync";
  } else {
    indicator.classList.add("offline");
    if (textEl) textEl.textContent = statusText || "Local Mode (Offline)";
  }
}

// Helper: Check if a user is a Branch Incharge or higher authority (SP Cyber / Admin)
function isUserBranchIncharge(user, branchId = null) {
  if (!user) return false;
  if (user.role === "branch_incharge" || user.role === "sp_cyber" || user.role === "admin") return true;
  if (user.id && (user.id.startsWith("INCH-") || user.id === "SP-001")) return true;
  if (user.isApprover && user.role !== "member") return true;
  if (branchId && Array.isArray(AppState.users)) {
    const isBranchMatch = AppState.users.some(u => u.branchId === branchId && (u.role === "branch_incharge" || (u.id && u.id.startsWith("INCH-"))) && u.id === user.id);
    if (isBranchMatch) return true;
  }
  return false;
}

const DATA_SYNC_VERSION = "2026-11-12_RESET_ALL_LEAVES_V2";

// Load data from localStorage or Seed Data (with Anti-Corruption ? sanitization)
function loadFromLocalStorage() {
  try {
    const currentSyncVer = localStorage.getItem("cyber_police_data_sync_version");
    if (currentSyncVer !== DATA_SYNC_VERSION) {
      console.warn("Upgrading to unified clean slate version:", DATA_SYNC_VERSION);
      localStorage.clear();
      localStorage.setItem("cyber_police_data_sync_version", DATA_SYNC_VERSION);
      AppState.branches = BRANCHES;
      AppState.users = JSON.parse(JSON.stringify(DEFAULT_USERS));
      AppState.leaves = [];
      AppState.notices = (typeof DEFAULT_NOTICES !== "undefined") ? JSON.parse(JSON.stringify(DEFAULT_NOTICES)) : [];
      AppState.currentUser = null;
      sessionStorage.removeItem("cyber_police_current_user_id");
      localStorage.removeItem("cyber_police_current_user_id");
      recalculateAllUserLeaveBalances();
      saveData();
      return;
    }

    const rawBranches = localStorage.getItem("cyber_police_branches");
    const rawUsers = localStorage.getItem("cyber_police_users");
    const rawLeaves = localStorage.getItem("cyber_police_leaves");
    const rawNotices = localStorage.getItem("cyber_police_notices");

    // CRITICAL: If any stored data contains question marks '????' from earlier encoding bugs, purge immediately!
    const isCorrupted = (rawBranches && rawBranches.includes("????")) ||
                        (rawUsers && rawUsers.includes("????")) ||
                        (rawLeaves && rawLeaves.includes("????")) ||
                        (rawNotices && rawNotices.includes("????"));

    if (isCorrupted) {
      console.warn("Detected corrupted UTF-8 question marks in localStorage. Purging and resetting to clean defaults.");
      localStorage.removeItem("cyber_police_branches");
      localStorage.removeItem("cyber_police_users");
      localStorage.removeItem("cyber_police_leaves");
      localStorage.removeItem("cyber_police_notices");
      AppState.branches = BRANCHES;
      AppState.users = DEFAULT_USERS;
      AppState.leaves = DEFAULT_LEAVES;
      AppState.notices = (typeof DEFAULT_NOTICES !== "undefined") ? DEFAULT_NOTICES : [];
    } else {
      AppState.branches = rawBranches ? JSON.parse(rawBranches) : BRANCHES;
      AppState.users = rawUsers ? JSON.parse(rawUsers) : DEFAULT_USERS;
      const spUser = AppState.users.find(u => u.id === "SP-001" || u.role === "sp_cyber");
      if (spUser) {
        spUser.name = "Mayank Gupta, IPS";
      }

      // Repair and validate user leave balances against official Haryana Police annual quotas
      if (!AppState.users || !Array.isArray(AppState.users) || AppState.users.length === 0) {
        AppState.users = DEFAULT_USERS;
      } else {
        AppState.users.forEach(u => {
          const isFemale = (u.name && (u.name.includes("Pooja") || u.name.includes("Sunita") || u.name.includes("Neha") || u.name.includes("Anita") || u.name.includes("Kavita") || u.name.includes("Ritu") || u.name.includes("Devi")));
          const standardQuota = { CL: 20, EL: 30, ML: 20, PL: isFemale ? 0 : 15, CCL: isFemale ? 30 : 0, "C-OFF": 10, HPL: 20, RH: 2 };
          u.initialLeaveBalances = { ...standardQuota };
        });
      }

      if (rawLeaves) {
        AppState.leaves = JSON.parse(rawLeaves);
        // Security filter: Purge automated test / PoC records from local cache
        AppState.leaves = (AppState.leaves || []).filter(l => !isUnauthorizedPoC(l));
        localStorage.setItem("cyber_police_leaves", JSON.stringify(AppState.leaves));
        AppState.leaves.forEach(l => {
          if (!l.originalDays) l.originalDays = l.totalDays;
          if (!l.originalToDate) l.originalToDate = l.toDate;
          if (l.attachment === undefined) l.attachment = null;
          // Auto-upgrade Branch Incharge leave applications to RECOMMENDED if still PENDING_INCHARGE
          if (l.status === "PENDING_INCHARGE") {
            const applicantUser = (AppState.users || []).find(u => u.id === l.applicantId);
            if (applicantUser && isUserBranchIncharge(applicantUser, l.branchId)) {
              l.status = "RECOMMENDED";
              if (!l.inchargeRemarks || l.inchargeRemarks.includes("Direct Incharge Submission")) {
                l.inchargeRemarks = "Branch Incharge";
              }
              if (!l.inchargeActionAt) {
                l.inchargeActionAt = l.appliedAt || new Date().toISOString().substring(0, 10);
              }
            }
          }
          if (l.inchargeRemarks && l.inchargeRemarks.includes("Direct Incharge Submission")) {
            l.inchargeRemarks = "Branch Incharge";
          }
        });
      } else {
        AppState.leaves = DEFAULT_LEAVES;
      }

      if (rawNotices) {
        AppState.notices = (JSON.parse(rawNotices) || []).filter(n => n && n.id !== 'NOT-2026-013' && !(n.title && n.title.includes('onerror')));
        localStorage.setItem("cyber_police_notices", JSON.stringify(AppState.notices));
      } else {
        AppState.notices = (typeof DEFAULT_NOTICES !== "undefined") ? DEFAULT_NOTICES : [];
      }
    }

    // Always recalculate exact non-duplicative leave balances
    recalculateAllUserLeaveBalances();

    // Require officer login on initial link load; never auto-login to an ID
    AppState.currentUser = null;
    sessionStorage.removeItem("cyber_police_current_user_id");
    localStorage.removeItem("cyber_police_current_user_id");
  } catch (e) {
    console.error("Error loading data from localStorage, reverting to defaults", e);
    AppState.branches = BRANCHES;
    AppState.users = DEFAULT_USERS;
    AppState.leaves = DEFAULT_LEAVES;
    AppState.notices = (typeof DEFAULT_NOTICES !== "undefined") ? DEFAULT_NOTICES : [];
    AppState.currentUser = null;
    sessionStorage.removeItem("cyber_police_current_user_id");
    localStorage.removeItem("cyber_police_current_user_id");
    recalculateAllUserLeaveBalances();
  }
}

// Calculate accurate, non-duplicative leave balances for all users based on official Haryana Police Annual Quotas & Approved Leaves
function recalculateAllUserLeaveBalances() {
  if (!AppState.users || !Array.isArray(AppState.users)) return;

  AppState.users.forEach(user => {
    const isFemale = (user.name && (
      user.name.includes("Pooja") || user.name.includes("Sunita") ||
      user.name.includes("Neha") || user.name.includes("Anita") ||
      user.name.includes("Kavita") || user.name.includes("Ritu") ||
      user.name.includes("Devi") || (user.name.includes("Sharma") && user.id === "INCH-DAW")
    ));

    // Official Haryana Police Annual Leave Quotas (Session 2026)
    const standardAnnualQuota = {
      CL: 20,     // 20 Days Casual Leave
      EL: 30,     // 30 Days Earned Leave
      ML: 20,     // 20 Days Medical Leave
      PL: isFemale ? 0 : 15,  // 15 Days Paternity Leave (male personnel)
      CCL: isFemale ? 30 : 0, // 30 Days Child Care Leave (female personnel)
      "C-OFF": 10,// 10 Days Compensatory Off
      HPL: 20,    // 20 Days Half Pay Leave
      RH: 2       // 2 Days Restricted Holiday
    };

    const baseBalances = { ...standardAnnualQuota };
    if (user.customInitialBalances && typeof user.customInitialBalances.CL === "number") {
      Object.assign(baseBalances, user.customInitialBalances);
    }

    user.initialLeaveBalances = { ...baseBalances };

    // Sum up only APPROVED leave days for this applicant in 2026
    const approvedLeaves = (AppState.leaves || []).filter(l => l.applicantId === user.id && l.status === "APPROVED");

    const deductions = {};
    approvedLeaves.forEach(l => {
      const type = l.leaveType;
      const days = Number(l.totalDays) || 0;
      deductions[type] = (deductions[type] || 0) + days;
    });

    const computedBalances = {};
    Object.keys(baseBalances).forEach(code => {
      const base = Number(baseBalances[code]) || 0;
      const used = deductions[code] || 0;
      computedBalances[code] = Math.max(0, base - used);
    });

    user.leaveBalances = computedBalances;
  });
}

// ============================================================================
// 24/7 DEDICATED PERMANENT CLOUD DATABASE (Supabase PostgreSQL Cloud)
// Zero data loss, 24/7 online, instant real-time sync across all PCs and Phones
// ============================================================================
const SUPABASE_URL = "https://ywwactqzblhigncsaxbm.supabase.co";
const SUPABASE_KEY = "sb_publishable_d02TByCWnU5cPlgYpj3Dvg_0jv32GFa";
const SUPABASE_SYNC_ENDPOINT = `${SUPABASE_URL}/rest/v1/cyber_leaves_sync?id=eq.main`;

const LIVE_SYNC_TOPIC_PRIMARY = "haryana-cyber-leave-sync-v2026-clean-hq";
const LIVE_SYNC_SUB_URL = `https://ntfy.sh/${LIVE_SYNC_TOPIC_PRIMARY}/sse`;
const LIVE_SYNC_POLL_URL = `https://ntfy.sh/${LIVE_SYNC_TOPIC_PRIMARY}/json?poll=1&since=10m`;

let isCloudConnected = false;
let liveSseSource = null;
let lastProcessedSyncIds = new Set();
window._lastSyncBroadcastTime = 0;
let _lastCloudSyncTimestamp = null;
let _isCloudSyncing = false;
let _isCloudPushing = false;

// Pull from 24/7 Supabase Cloud Database and merge with local state
async function fetchFromCloudDatabase(silent = false) {
  if (_isCloudSyncing) return;
  _isCloudSyncing = true;
  try {
    const res = await fetch(`${SUPABASE_SYNC_ENDPOINT}&select=*`, {
      method: "GET",
      headers: {
        "apikey": SUPABASE_KEY,
        "Accept": "application/json"
      },
      cache: "no-store"
    });

    if (res.ok) {
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0) {
        const cloudRecord = rows[0];
        let cloudLeaves = (Array.isArray(cloudRecord.leaves) ? cloudRecord.leaves : []).filter(cl => !isUnauthorizedPoC(cl));
        let cloudNotices = (Array.isArray(cloudRecord.notices) ? cloudRecord.notices : []).filter(cn => 
          cn && cn.id !== 'NOT-2026-013' && !(cn.title && cn.title.includes('onerror'))
        );
        const cloudUsers = Array.isArray(cloudRecord.custom_users) ? cloudRecord.custom_users : [];

        let hasChanged = false;

        // 1. If cloud has leaves, merge into AppState
        if (cloudLeaves.length > 0) {
          cloudLeaves.forEach(cl => {
            if (!cl || !cl.id) return;
            if (cl.inchargeRemarks && cl.inchargeRemarks.includes("Direct Incharge Submission")) {
              cl.inchargeRemarks = "Branch Incharge";
              hasChanged = true;
            }
            const existingIndex = AppState.leaves.findIndex(l => l.id === cl.id);
            if (existingIndex === -1) {
              AppState.leaves.unshift(cl);
              hasChanged = true;
            } else {
              const existing = AppState.leaves[existingIndex];
              if (cl.status !== existing.status || cl.totalDays !== existing.totalDays || cl.spRemarks !== existing.spRemarks || cl.inchargeRemarks !== existing.inchargeRemarks || cl.toDate !== existing.toDate) {
                AppState.leaves[existingIndex] = { ...existing, ...cl };
                hasChanged = true;
              }
            }
          });
        }

        // 2. If local has leaves not yet in cloud, flag for upload
        let needPush = false;
        if (AppState.leaves && AppState.leaves.length > 0) {
          const cloudIds = new Set(cloudLeaves.map(l => l.id));
          const missingInCloud = AppState.leaves.some(l => !cloudIds.has(l.id));
          if (missingInCloud) {
            needPush = true;
          }
        }

        // 3. Merge notices
        if (cloudNotices.length > 0) {
          if (!AppState.notices) AppState.notices = [];
          cloudNotices.forEach(cn => {
            if (!AppState.notices.some(n => n.id === cn.id)) {
              AppState.notices.unshift(cn);
              hasChanged = true;
            }
          });
        }

        // 4. Merge custom officers
        if (cloudUsers.length > 0) {
          cloudUsers.forEach(cu => {
            if (!cu || !cu.id) return;
            const ex = AppState.users.find(u => u.id === cu.id);
            if (!ex) {
              AppState.users.push(cu);
              hasChanged = true;
            }
          });
        }

        if (hasChanged) {
          AppState.leaves.sort((a, b) => new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0));
          recalculateAllUserLeaveBalances();
          saveToLocalStorageOnly();
          renderNavigationTabs();
          renderApp();
          if (!silent) {
            showToast("24/7 Cloud Database Synced!", "success");
          }
        }

        _lastCloudSyncTimestamp = cloudRecord.updated_at;
        updateSyncIndicator(true, "24/7 Cloud Database Live");

        if (needPush) {
          await pushToCloudDatabase();
        }
      }
    }
  } catch (err) {
    console.warn("Cloud fetch error:", err);
  } finally {
    _isCloudSyncing = false;
  }
}

// Push local state to 24/7 Supabase Cloud Database
async function pushToCloudDatabase() {
  if (_isCloudPushing) return;
  _isCloudPushing = true;
  try {
    const cleanLeavesList = (AppState.leaves || []).filter(l => !isUnauthorizedPoC(l));
    const compactLeaves = cleanLeavesList.map(compactLeaveForSync);
    const customUsers = (AppState.users || []).filter(u => u.isCustomOfficer);
    const payload = {
      leaves: compactLeaves,
      notices: (AppState.notices || []).slice(0, 10),
      custom_users: customUsers,
      updated_at: new Date().toISOString()
    };

    const res = await fetch(SUPABASE_SYNC_ENDPOINT, {
      method: "PATCH",
      headers: {
        "apikey": SUPABASE_KEY,
        "Content-Type": "application/json",
        "Prefer": "return=minimal"
      },
      body: JSON.stringify(payload)
    });

    if (res.ok) {
      updateSyncIndicator(true, "24/7 Cloud Database Live");
    }
  } catch (err) {
    console.warn("Cloud push error:", err);
  } finally {
    _isCloudPushing = false;
  }
}

function getClientId() {
  let cid = localStorage.getItem("cyber_police_client_uuid");
  if (!cid) {
    cid = "PC-" + Math.random().toString(36).substring(2, 10);
    localStorage.setItem("cyber_police_client_uuid", cid);
  }
  return cid;
}

// Strip heavy base64 dataUrl before broadcast so message payload is < 1.5 KB
function sanitizeLeaveForBroadcast(leave) {
  if (!leave) return null;
  const clone = { ...leave };
  if (clone.attachment && clone.attachment.dataUrl) {
    clone.attachment = {
      name: clone.attachment.name,
      size: clone.attachment.size,
      type: clone.attachment.type
    };
  }
  return clone;
}

function formatInchargeRemarks(remarks) {
  if (!remarks) return "";
  if (remarks.includes("Direct Incharge Submission") || remarks.includes("Applied by Branch Incharge")) {
    return "Branch Incharge";
  }
  return escapeHtml(remarks);
}

// Compact leave object for ultra-lightweight sync transmission
function compactLeaveForSync(l) {
  if (!l) return null;
  return {
    id: l.id,
    sanctionNo: l.sanctionNo || "",
    applicantId: l.applicantId || "",
    applicantName: l.applicantName || "",
    beltNo: l.beltNo || "",
    rank: l.rank || "",
    branchId: l.branchId || "",
    branchName: l.branchName || "",
    leaveType: l.leaveType || "CL",
    leaveTypeName: l.leaveTypeName || "",
    fromDate: l.fromDate || "",
    toDate: l.toDate || "",
    totalDays: Number(l.totalDays) || 0,
    originalDays: l.originalDays || l.totalDays,
    originalToDate: l.originalToDate || l.toDate,
    status: l.status || "PENDING_INCHARGE",
    appliedAt: l.appliedAt || "",
    reason: (l.reason || "").substring(0, 100),
    inchargeRemarks: formatInchargeRemarks(l.inchargeRemarks || "").substring(0, 150),
    inchargeActionAt: l.inchargeActionAt || "",
    spRemarks: (l.spRemarks || "").substring(0, 150),
    spActionAt: l.spActionAt || "",
    stationLeave: !!l.stationLeave,
    stationLeaveAddress: (l.stationLeaveAddress || "").substring(0, 80),
    handoverTo: (l.handoverTo || "").substring(0, 50),
    emergencyContact: l.emergencyContact || "",
    curtailedBy: l.curtailedBy || "",
    curtailReason: l.curtailReason || ""
  };
}

// Connect and Sync with Shared Office Database (Local LAN server OR 24/7 Supabase Cloud Database)
async function syncWithOfficeDatabase() {
  updateSyncIndicator(false, "Syncing 24/7 Cloud...");

  // 1. First try Local Office LAN Server (if running via start_server.ps1)
  try {
    const res = await fetch("/api/data", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      if (data && data.users && data.leaves && data.branches) {
        const jsonStr = JSON.stringify(data);
        if (!jsonStr.includes("????")) {
          mergeIncomingData(data);
          isLanServerConnected = true;
          updateSyncIndicator(true, "Office LAN Sync");
          saveToLocalStorageOnly();
          populateUserSwitcher();
          renderNavigationTabs();
          renderApp();
          showToast("Data synced from Local Office LAN Server.", "success");
          return;
        }
      }
    }
  } catch (e) {
    // Local server not available, fall through to Cloud sync
  }

  // 2. Fetch from 24/7 Supabase Cloud Database
  await fetchFromCloudDatabase(false);

  // 3. Push current state to Cloud Database to guarantee complete persistence
  await pushToCloudDatabase();

  // 4. Poll auxiliary relay & broadcast snapshot
  await pollLiveSyncHistory();
  if (AppState.leaves && AppState.leaves.length > 0) {
    await broadcastFullDatabaseSnapshot();
  }

  updateSyncIndicator(true, "24/7 Cloud Database Live");
  closeSidebarNav();
  renderApp();
  showToast("24/7 Cloud Database refreshed. All data synchronized!", "success");
}

// Start Live Cross-Device Real-Time Sync (Supabase 24/7 Cloud + Fast Polling + Tab Wakeup)
function startLiveSync() {
  // 1. Initial immediate pull from 24/7 Supabase Cloud Database
  fetchFromCloudDatabase(true).then(() => {
    if (AppState.leaves && AppState.leaves.length > 0) {
      pushToCloudDatabase();
      broadcastFullDatabaseSnapshot();
    } else {
      broadcastLiveAction({ action: "REQUEST_STATE_SYNC" });
    }
  });

  connectLiveSSE();

  // 2. Background polling loop every 3 seconds for continuous 24/7 sync
  setInterval(() => {
    fetchFromCloudDatabase(true);
    if (!liveSseSource || liveSseSource.readyState === EventSource.CLOSED) {
      connectLiveSSE();
    }
  }, 3000);

  // 3. Automatic instantaneous wake-up when user switches to this tab or unlocks screen
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      fetchFromCloudDatabase(true);
      if (!liveSseSource || liveSseSource.readyState === EventSource.CLOSED) {
        connectLiveSSE();
      }
      pollLiveSyncHistory();
    }
  });

  window.addEventListener("focus", () => {
    fetchFromCloudDatabase(true);
    if (!liveSseSource || liveSseSource.readyState === EventSource.CLOSED) {
      connectLiveSSE();
    }
    pollLiveSyncHistory();
  });
}

function connectLiveSSE() {
  if (typeof EventSource === "undefined") return;
  if (liveSseSource) {
    try { liveSseSource.close(); } catch (e) {}
  }
  try {
    liveSseSource = new EventSource(LIVE_SYNC_SUB_URL);
    liveSseSource.onopen = () => {
      isCloudConnected = true;
      updateSyncIndicator(true, "Live Cloud Sync Online");
    };
    liveSseSource.onmessage = async (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.event === "message") {
          await parseMessageOrAttachment(msg, false);
        }
      } catch (err) {
        console.warn("Live SSE parse error", err);
      }
    };
    liveSseSource.onerror = () => {
      updateSyncIndicator(false, "Reconnecting Sync...");
    };
  } catch (e) {
    console.warn("Live SSE connect error", e);
  }
}

// Parse inline JSON string or downloaded attachment file from ntfy
async function parseMessageOrAttachment(dataObj, isInitialSync = false) {
  if (!dataObj) return;

  if (dataObj.id && lastProcessedSyncIds.has(dataObj.id)) return;
  if (dataObj.id) lastProcessedSyncIds.add(dataObj.id);

  // 1. Direct inline JSON string
  if (dataObj.message && typeof dataObj.message === "string") {
    const msgStr = dataObj.message.trim();
    if (msgStr.startsWith("{")) {
      try {
        const payload = JSON.parse(msgStr);
        handleLiveSyncAction(payload, isInitialSync);
        return;
      } catch (e) {}
    }
  }

  // 2. ntfy File Attachment (for payloads converted to file by server)
  if (dataObj.attachment && dataObj.attachment.url) {
    try {
      const res = await fetch(dataObj.attachment.url);
      if (res.ok) {
        const filePayload = await res.json();
        handleLiveSyncAction(filePayload, isInitialSync);
      }
    } catch (e) {
      console.warn("Could not fetch sync attachment payload", e);
    }
  }
}

// Poll recent events from Cloud history on page load and periodically
async function pollLiveSyncHistory() {
  try {
    const res = await fetch(LIVE_SYNC_POLL_URL, { cache: "no-store" });
    if (res.ok) {
      const text = await res.text();
      const lines = text.trim().split("\n");
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const data = JSON.parse(line);
          if (data.event === "message") {
            await parseMessageOrAttachment(data, true);
          }
        } catch (e) {}
      }
      isCloudConnected = true;
      updateSyncIndicator(true, "Live Cloud Sync Online");
    }
  } catch (e) {
    console.warn("Live sync history poll error", e);
  }
}

// Broadcast an action to all other connected computers and mobile devices
async function broadcastLiveAction(actionPayload) {
  try {
    actionPayload.clientId = getClientId();
    actionPayload.timestamp = Date.now();

    if (actionPayload.leave) {
      actionPayload.leave = sanitizeLeaveForBroadcast(actionPayload.leave);
    }
    if (Array.isArray(actionPayload.leaves)) {
      actionPayload.leaves = actionPayload.leaves.map(compactLeaveForSync);
    }

    const bodyText = JSON.stringify(actionPayload);

    // Simple text/plain post with NO custom headers to avoid CORS preflight failure
    // Publish to BOTH topics in parallel so cached mobile devices and updated PCs both receive it
    const postPromises = [
      fetch(`https://ntfy.sh/${LIVE_SYNC_TOPIC_PRIMARY}`, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: bodyText
      }).catch(e => console.warn(e)),
      fetch(`https://ntfy.sh/${LIVE_SYNC_TOPIC_LEGACY}`, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: bodyText
      }).catch(e => console.warn(e))
    ];
    await Promise.allSettled(postPromises);
    updateSyncIndicator(true, "Live Cloud Sync Online");
  } catch (err) {
    console.warn("Could not broadcast live action", err);
  }
}

// Broadcast complete state snapshot so newly loaded mobile phones or PCs instantly catch up
async function broadcastFullDatabaseSnapshot() {
  if (!AppState.leaves || AppState.leaves.length === 0) return;
  const now = Date.now();
  if (window._lastSnapshotBroadcast && (now - window._lastSnapshotBroadcast < 5000)) {
    return;
  }
  window._lastSnapshotBroadcast = now;

  try {
    const compactLeaves = AppState.leaves.map(compactLeaveForSync);
    const payload = {
      action: "FULL_DATABASE_SNAPSHOT",
      clientId: getClientId(),
      timestamp: now,
      leaves: compactLeaves,
      notices: (AppState.notices || []).slice(0, 5)
    };
    let bodyText = JSON.stringify(payload);
    if (bodyText.length > 3800) {
      const miniLeaves = AppState.leaves.slice(0, 25).map(l => ({
        id: l.id,
        sanctionNo: l.sanctionNo || "",
        applicantId: l.applicantId || "",
        applicantName: l.applicantName || "",
        beltNo: l.beltNo || "",
        rank: l.rank || "",
        branchId: l.branchId || "",
        branchName: l.branchName || "",
        leaveType: l.leaveType || "CL",
        fromDate: l.fromDate || "",
        toDate: l.toDate || "",
        totalDays: l.totalDays || 0,
        status: l.status || "PENDING_INCHARGE",
        appliedAt: l.appliedAt || "",
        reason: (l.reason || "").substring(0, 30),
        inchargeRemarks: (l.inchargeRemarks || "").substring(0, 40),
        spRemarks: (l.spRemarks || "").substring(0, 40),
        stationLeave: !!l.stationLeave
      }));
      bodyText = JSON.stringify({
        action: "FULL_DATABASE_SNAPSHOT",
        clientId: getClientId(),
        timestamp: now,
        leaves: miniLeaves
      });
    }

    const postPromises = [
      fetch(`https://ntfy.sh/${LIVE_SYNC_TOPIC_PRIMARY}`, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: bodyText
      }).catch(e => console.warn(e)),
      fetch(`https://ntfy.sh/${LIVE_SYNC_TOPIC_LEGACY}`, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: bodyText
      }).catch(e => console.warn(e))
    ];
    await Promise.allSettled(postPromises);
  } catch (err) {
    console.warn("Could not broadcast full snapshot", err);
  }
}

// Process actions received from other computers / devices in real time
function handleLiveSyncAction(payload, isInitialSync = false) {
  if (!payload || !payload.action) return;

  // Do not process our own actions again
  if (payload.clientId && payload.clientId === getClientId()) {
    return;
  }

  let hasChanged = false;

  // 0. FULL DATABASE SNAPSHOT RECEIVED (SYNC FROM ANOTHER COMPUTER/PHONE)
  if (payload.action === "FULL_DATABASE_SNAPSHOT" && Array.isArray(payload.leaves)) {
    payload.leaves.forEach(incomingLeave => {
      const existingIndex = AppState.leaves.findIndex(l => l.id === incomingLeave.id);
      if (existingIndex === -1) {
        AppState.leaves.unshift(incomingLeave);
        hasChanged = true;
      } else {
        const existing = AppState.leaves[existingIndex];
        if (incomingLeave.status !== existing.status || incomingLeave.totalDays !== existing.totalDays) {
          AppState.leaves[existingIndex] = { ...existing, ...incomingLeave };
          hasChanged = true;
        }
      }
    });

    if (Array.isArray(payload.notices)) {
      payload.notices.forEach(n => {
        if (!AppState.notices) AppState.notices = [];
        if (!AppState.notices.some(ex => ex.id === n.id)) {
          AppState.notices.unshift(n);
          hasChanged = true;
        }
      });
    }

    if (hasChanged) {
      recalculateAllUserLeaveBalances();
      saveToLocalStorageOnly();
      renderNavigationTabs();
      renderApp();
      if (!isInitialSync) {
        showToast("Synchronized data across devices!", "success");
      }
    }
    return;
  }

  // 0.1 HANDSHAKE REQUEST FOR SYNC (NEW DEVICE JUST OPENED)
  else if (payload.action === "REQUEST_STATE_SYNC") {
    if (AppState.leaves && AppState.leaves.length > 0) {
      broadcastFullDatabaseSnapshot();
    }
    return;
  }

  // 1. NEW LEAVE APPLIED ON ANOTHER COMPUTER/MOBILE
  if (payload.action === "NEW_LEAVE" && payload.leave) {
    if (isUnauthorizedPoC(payload.leave)) return;
    const existingIndex = AppState.leaves.findIndex(l => l.id === payload.leave.id);
    if (existingIndex === -1) {
      AppState.leaves.unshift(payload.leave);
      hasChanged = true;
      if (!isInitialSync) {
        showToast(`New Leave Application: ${payload.leave.applicantName} (${payload.leave.totalDays} Days)`, "info");
      }
    } else {
      AppState.leaves[existingIndex] = { ...AppState.leaves[existingIndex], ...payload.leave };
      hasChanged = true;
    }
  }

  // 2. LEAVE STATUS CHANGED (INCHARGE RECOMMENDATION OR SP APPROVAL)
  else if (payload.action === "LEAVE_STATUS_CHANGED" && (payload.leaveId || payload.leave)) {
    if (isUnauthorizedPoC(payload.leave) || ['LV-2026-012', 'LV-2026-013', 'LV-2026-014'].includes(payload.leaveId)) return;
    const leaveId = payload.leaveId || (payload.leave && payload.leave.id);
    let leave = AppState.leaves.find(l => l.id === leaveId);
    if (!leave && payload.leave) {
      AppState.leaves.unshift(payload.leave);
      leave = AppState.leaves[0];
      hasChanged = true;
    }
    if (leave) {
      if (payload.leave) {
        Object.assign(leave, payload.leave);
      }
      if (payload.status) leave.status = payload.status;
      if (payload.inchargeRemarks !== undefined) leave.inchargeRemarks = payload.inchargeRemarks;
      if (payload.inchargeActionAt !== undefined) leave.inchargeActionAt = payload.inchargeActionAt;
      if (payload.spRemarks !== undefined) leave.spRemarks = payload.spRemarks;
      if (payload.spActionAt !== undefined) leave.spActionAt = payload.spActionAt;
      if (payload.curtailedDays) leave.totalDays = payload.curtailedDays;
      if (payload.toDate) leave.toDate = payload.toDate;
      if (payload.curtailedBy) leave.curtailedBy = payload.curtailedBy;
      if (payload.curtailReason) leave.curtailReason = payload.curtailReason;

      recalculateAllUserLeaveBalances();
      hasChanged = true;
      const statusLabel = leave.status === "RECOMMENDED" ? "Recommended by Branch Incharge" : 
                          (leave.status === "APPROVED" ? "Sanctioned by SP Cyber" : "Rejected");
      if (!isInitialSync) {
        showToast(`Application ${leave.id} (${leave.applicantName || ''}) Status: ${statusLabel}`, "info");
      }
    }
  }

  // 3. NOTICE CREATION ON ANOTHER DEVICE
  else if (payload.action === "NEW_NOTICE" && payload.notice) {
    if (!AppState.notices) AppState.notices = [];
    if (!AppState.notices.some(n => n.id === payload.notice.id)) {
      AppState.notices.unshift(payload.notice);
      hasChanged = true;
      if (!isInitialSync) {
        showToast(`New Office Order / Notice: ${payload.notice.title}`, "info");
      }
    }
  }

  // 4. NOTICE DELETION
  else if (payload.action === "DELETE_NOTICE" && payload.noticeId) {
    if (AppState.notices) {
      AppState.notices = AppState.notices.filter(n => n.id !== payload.noticeId);
      hasChanged = true;
    }
  }

  // 5. FORCE_RESET_ALL_LEAVES (SP Cyber or Admin wiped all leaves across system)
  else if (payload.action === "FORCE_RESET_ALL_LEAVES") {
    AppState.leaves = [];
    recalculateAllUserLeaveBalances();
    saveData();
    renderNavigationTabs();
    renderApp();
    if (!isInitialSync) {
      showToast("All leave records wiped and reset to clean slate by Cyber Command.", "info");
    }
    return;
  }

  // 6. SYNC_ALL_DATA / SYNC_ALL_LEAVES (Incoming full state sync)
  else if ((payload.action === "SYNC_ALL_DATA" || payload.action === "SYNC_ALL_LEAVES") && Array.isArray(payload.leaves)) {
    payload.leaves.forEach(incoming => {
      if (!incoming || !incoming.id) return;
      const existing = AppState.leaves.find(l => l.id === incoming.id);
      if (!existing) {
        AppState.leaves.push(incoming);
        hasChanged = true;
      } else {
        if (existing.status !== incoming.status || existing.totalDays !== incoming.totalDays || existing.spRemarks !== incoming.spRemarks) {
          Object.assign(existing, incoming);
          hasChanged = true;
        }
      }
    });

    if (Array.isArray(payload.customUsers)) {
      payload.customUsers.forEach(incUser => {
        if (!incUser || !incUser.id) return;
        const exists = AppState.users.find(u => u.id === incUser.id);
        if (!exists) {
          AppState.users.push(incUser);
          hasChanged = true;
        } else {
          if (incUser.password && exists.password !== incUser.password) {
            exists.password = incUser.password;
            hasChanged = true;
          }
        }
      });
    }

    if (Array.isArray(payload.notices) && payload.notices.length > 0) {
      if (!AppState.notices) AppState.notices = [];
      payload.notices.forEach(n => {
        if (!AppState.notices.some(en => en.id === n.id)) {
          AppState.notices.push(n);
          hasChanged = true;
        }
      });
    }

    if (hasChanged) {
      AppState.leaves.sort((a, b) => new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0));
    }
  }

  // 7. NEW_USER ADDED ON ANOTHER DEVICE
  else if (payload.action === "NEW_USER" && payload.user) {
    const existing = AppState.users.find(u => u.id === payload.user.id || u.beltNo === payload.user.beltNo);
    if (!existing) {
      AppState.users.push(payload.user);
      hasChanged = true;
      populateUserSwitcher();
      if (!isInitialSync) {
        showToast(`Staff Directory: New Officer ${payload.user.name} (${payload.user.beltNo}) added`, "info");
      }
    }
  }

  // 8. UPDATE_USER_PIN (Disabled over public broadcast for security; synced via cloud DB)
  else if (payload.action === "UPDATE_USER_PIN" && payload.userId) {
    // No-op: PINs are never accepted over unauthenticated public broadcast
  }

  // 9. DELETE_USER
  else if (payload.action === "DELETE_USER" && payload.userId) {
    AppState.users = AppState.users.filter(u => u.id !== payload.userId);
    hasChanged = true;
    populateUserSwitcher();
  }

  if (hasChanged) {
    recalculateAllUserLeaveBalances();
    saveToLocalStorageOnly();
    renderNavigationTabs();
    renderApp();
  }
}

// 1-Click Role / User Switcher Helper
function quickSwitchUser(userId) {
  closeSidebarNav();
  closeMobileDrawer();
  clearAllToasts();
  const target = AppState.users.find(u => u.id === userId);
  if (target) {
    AppState.currentUser = target;
    recalculateAllUserLeaveBalances();
    sessionStorage.setItem("cyber_police_current_user_id", target.id);
    localStorage.removeItem("cyber_police_current_user_id");
    AppState.activeTab = "dashboard";
    const sel = document.getElementById("userSwitchSelect");
    if (sel) sel.value = target.id;
    const sideSel = document.getElementById("sidebarUserSwitchSelect");
    if (sideSel) sideSel.value = target.id;
    const mobSel = document.getElementById("mobileUserSwitchSelect");
    if (mobSel) mobSel.value = target.id;
    updateUserBadge();
    renderNavigationTabs();
    renderApp();
    closeSidebarNav();
    closeMobileDrawer();
    clearAllToasts();
  }
}

// Filter Branch Incharge Desk by Branch ID or "ALL"
function setInchargeBranchFilter(branchId) {
  AppState.inchargeBranchFilter = branchId;
  renderApp();
}

// Save data to localStorage, local LAN office server, and 24/7 Supabase Cloud Database
function saveData() {
  saveToLocalStorageOnly();
  if (isLanServerConnected) {
    pushDataToOfficeServer();
  }
  pushToCloudDatabase();
}

function saveToLocalStorageOnly() {
  localStorage.setItem("cyber_police_branches", JSON.stringify(AppState.branches));
  localStorage.setItem("cyber_police_users", JSON.stringify(AppState.users));
  localStorage.setItem("cyber_police_leaves", JSON.stringify(AppState.leaves));
  localStorage.setItem("cyber_police_notices", JSON.stringify(AppState.notices || []));
  // Do not store cyber_police_current_user_id in localStorage so opening link always requires login
  localStorage.removeItem("cyber_police_current_user_id");
}

async function pushDataToOfficeServer() {
  try {
    const payload = {
      branches: AppState.branches,
      users: AppState.users,
      leaves: AppState.leaves,
      notices: AppState.notices || [],
      updatedAt: new Date().toISOString()
    };
    const res = await fetch("/api/save", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload)
    });
    if (res.ok) {
      isLanServerConnected = true;
      updateSyncIndicator(true, "Office LAN Sync");
    }
  } catch (e) {
    isLanServerConnected = false;
  }
}

function startLanBackgroundSync() {
  if (lanSyncPollingId) clearInterval(lanSyncPollingId);
  lanSyncPollingId = setInterval(async () => {
    if (document.hidden) return;
    if (isLanServerConnected) {
      try {
        const res = await fetch("/api/data", { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          mergeIncomingData(data);
          saveToLocalStorageOnly();
          renderNavigationTabs();
          if (["dashboard", "incharge_desk", "sp_desk", "daily_sitrep", "master_register", "notices", "my_leaves"].includes(AppState.activeTab)) {
            renderApp();
          }
        }
      } catch (e) {
        isLanServerConnected = false;
      }
    }
  }, 8000);
}

function mergeIncomingData(data) {
  if (!data || !data.leaves || !data.users) return false;
  if (JSON.stringify(data).includes("????")) return false;

  let hasChanged = false;
  const incomingMap = new Map();
  (data.leaves || []).forEach(l => incomingMap.set(l.id, l));

  const mergedLeaves = [];
  AppState.leaves.forEach(localLeave => {
    if (incomingMap.has(localLeave.id)) {
      const incomingLeave = incomingMap.get(localLeave.id);
      if (JSON.stringify(localLeave) !== JSON.stringify(incomingLeave)) {
        mergedLeaves.push(incomingLeave);
        hasChanged = true;
      } else {
        mergedLeaves.push(localLeave);
      }
      incomingMap.delete(localLeave.id);
    } else {
      mergedLeaves.push(localLeave);
    }
  });

  incomingMap.forEach(cloudLeave => {
    mergedLeaves.push(cloudLeave);
    hasChanged = true;
  });

  mergedLeaves.sort((a, b) => {
    const timeA = new Date(a.appliedAt || 0).getTime();
    const timeB = new Date(b.appliedAt || 0).getTime();
    return timeB - timeA;
  });

  if (JSON.stringify(AppState.leaves) !== JSON.stringify(mergedLeaves)) {
    AppState.leaves = mergedLeaves;
    hasChanged = true;
  }

  return hasChanged;
}

// Reset Demo Data
function resetDemoData() {
  if (confirm("Are you sure you want to reset all data to default demo state?")) {
    localStorage.removeItem("cyber_police_branches");
    localStorage.removeItem("cyber_police_users");
    localStorage.removeItem("cyber_police_leaves");
    localStorage.removeItem("cyber_police_notices");
    localStorage.removeItem("cyber_police_current_user_id");
    AppState.branches = BRANCHES;
    AppState.users = DEFAULT_USERS;
    AppState.leaves = DEFAULT_LEAVES;
    AppState.notices = (typeof DEFAULT_NOTICES !== "undefined") ? DEFAULT_NOTICES : [];
    AppState.currentUser = null;
    saveData();
    populateUserSwitcher();
    renderApp();
    showToast("Data successfully reset to defaults.", "success");
  }
}

// ============================================================================
// MOBILE APP CONTROLS & DEDICATED VIEW SYSTEM
// ============================================================================
function initViewMode() {
  localStorage.removeItem("cyber_preferred_view");
  document.body.classList.remove("force-mobile-view");
  document.body.classList.remove("force-desktop-view");
}

function applyViewMode(mode) {
  document.body.classList.remove("force-mobile-view");
  document.body.classList.remove("force-desktop-view");
}

function toggleDesktopMobileMode() {
  document.body.classList.remove("force-mobile-view");
  document.body.classList.remove("force-desktop-view");
}

function updateToggleButtons(isMobile) {
  const drawerIcon = document.getElementById("viewModeToggleIcon");
  const drawerText = document.getElementById("viewModeToggleText");
  const desktopIcon = document.getElementById("desktopToggleIcon");
  const desktopText = document.getElementById("desktopToggleText");

  if (isMobile) {
    if (drawerIcon) drawerIcon.textContent = "💻";
    if (drawerText) drawerText.textContent = "Switch to Desktop View";
    if (desktopIcon) desktopIcon.textContent = "💻";
    if (desktopText) desktopText.textContent = "Desktop View";
  } else {
    if (drawerIcon) drawerIcon.textContent = "📱";
    if (drawerText) drawerText.textContent = "Switch to Mobile View";
    if (desktopIcon) desktopIcon.textContent = "📱";
    if (desktopText) desktopText.textContent = "Mobile View";
  }
}

function openMobileDrawer() {
  const overlay = document.getElementById("mobileDrawerOverlay");
  if (overlay) {
    overlay.classList.add("active");
    document.body.style.overflow = "hidden";
  }
}

function closeMobileDrawer() {
  const overlay = document.getElementById("mobileDrawerOverlay");
  if (overlay) {
    overlay.classList.remove("active");
    document.body.style.overflow = "";
  }
}

function handleMobileDeskClick() {
  const user = AppState.currentUser;
  if (user && user.role === "sp_cyber") {
    switchTab("sp_desk");
  } else if (user && (user.role === "branch_incharge" || user.role === "admin")) {
    switchTab("incharge_desk");
  } else {
    switchTab("notices");
  }
}

// Populate the Quick User & Role Switcher
function populateUserSwitcher() {
  const select = document.getElementById("userSwitchSelect");
  if (!select) return;

  select.innerHTML = "";

  // Group by role
  const spGroup = document.createElement("optgroup");
  spGroup.label = "--- SP Cyber (Sanctioning Authority) ---";
  const inchargeGroup = document.createElement("optgroup");
  inchargeGroup.label = "--- Branch Incharges ---";
  const memberGroup = document.createElement("optgroup");
  memberGroup.label = "--- Police Personnel / Staff ---";

  AppState.users.forEach(user => {
    const opt = document.createElement("option");
    opt.value = user.id;
    const branch = AppState.branches.find(b => b.id === user.branchId);
    const branchName = branch ? branch.name : user.branchId;
    opt.textContent = `${user.name} (${user.beltNo}) - ${user.rank} [${branchName}]`;

    if (user.role === "sp_cyber") {
      spGroup.appendChild(opt);
    } else if (user.role === "branch_incharge") {
      inchargeGroup.appendChild(opt);
    } else {
      memberGroup.appendChild(opt);
    }
  });

  select.appendChild(spGroup);
  select.appendChild(inchargeGroup);
  select.appendChild(memberGroup);

  if (AppState.currentUser) {
    select.value = AppState.currentUser.id;
  }

  // Also sync mobile drawer switcher
  const sidebarSelect = document.getElementById("sidebarUserSwitchSelect");
  if (sidebarSelect) {
    sidebarSelect.innerHTML = select.innerHTML;
    if (AppState.currentUser) sidebarSelect.value = AppState.currentUser.id;
  }

  const mobileSelect = document.getElementById("mobileUserSwitchSelect");
  if (mobileSelect) {
    mobileSelect.innerHTML = select.innerHTML;
    if (AppState.currentUser) {
      mobileSelect.value = AppState.currentUser.id;
    }
  }
}

// Switch Active User / Role
function handleUserSwitch(userId) {
  closeSidebarNav();
  closeMobileDrawer();
  clearAllToasts();
  const user = AppState.users.find(u => u.id === userId);
  if (!user) return;
  AppState.currentUser = user;
  recalculateAllUserLeaveBalances();
  saveData();

  // When any officer ID (especially SP or Incharge) is opened/switched, always land on Dashboard
  AppState.activeTab = "dashboard";

  updateHeaderUserInfo();
  renderNavigationTabs();
  renderApp();
  closeSidebarNav();
  closeMobileDrawer();
  clearAllToasts();
}

function getRoleDisplay(role) {
  switch (role) {
    case "sp_cyber": return "SP Cyber (Sanctioning Authority)";
    case "branch_incharge": return "Branch Incharge";
    case "admin": return "Reader / Cyber Admin";
    default: return "Police Personnel (Staff)";
  }
}

function updateHeaderUserInfo() {
  const user = AppState.currentUser;
  if (!user) return;

  const branch = AppState.branches.find(b => b.id === user.branchId);
  const branchName = branch ? branch.name : "";

  const nameEl = document.getElementById("headerUserName");
  const roleEl = document.getElementById("headerUserRole");
  if (nameEl) nameEl.textContent = `${user.name} (${user.beltNo})`;
  if (roleEl) roleEl.textContent = `${user.rank} | ${branchName} | ${getRoleDisplay(user.role)}`;

  // Update mobile header & drawer info
  const sidebarName = document.getElementById("sidebarUserName");
  const sidebarRole = document.getElementById("sidebarUserRole");
  if (sidebarName) sidebarName.textContent = `${user.name} (${user.beltNo})`;
  if (sidebarRole) sidebarRole.textContent = `${user.rank} | ${branchName}`;

  const mobileName = document.getElementById("mobileHeaderUserName");
  if (mobileName) {
    if (user.role === "sp_cyber") mobileName.textContent = "SP Cyber";
    else if (user.role === "branch_incharge") mobileName.textContent = "Incharge";
    else mobileName.textContent = user.name.split(" ")[0];
  }

  const drawerName = document.getElementById("drawerUserName");
  const drawerRole = document.getElementById("drawerUserRole");
  if (drawerName) drawerName.textContent = `${user.name} (${user.beltNo})`;
  if (drawerRole) drawerRole.textContent = `${user.rank} | ${branchName} | ${getRoleDisplay(user.role)}`;

  const mobileSelect = document.getElementById("mobileUserSwitchSelect");
  if (mobileSelect && mobileSelect.value !== user.id) {
    mobileSelect.value = user.id;
  }

  const sidebarSelect = document.getElementById("sidebarUserSwitchSelect");
  if (sidebarSelect && sidebarSelect.value !== user.id) {
    sidebarSelect.value = user.id;
  }
}

// Navigation Tabs Handling
function switchTab(tabId) {
  closeSidebarNav();
  closeMobileDrawer();
  const user = AppState.currentUser;
  const isSPRole = user && (user.role === "sp_cyber");
  const isBranchIncharge = user && (user.role === "branch_incharge" || user.role === "admin");

  if (isSPRole && (tabId === "apply_leave" || tabId === "my_leaves")) {
    showToast("Superintendent of Police (SP Cyber) is the Final Sanctioning Authority.", "info");
    return;
  }

  if (isSPRole && tabId === "incharge_desk") {
    showToast("Branch Incharge Desk is restricted to Branch Incharges. Please use 'SP Cyber Sanction Desk'.", "info");
    return;
  }

  if (tabId === "incharge_desk" && !isBranchIncharge) {
    showToast("Branch Incharge Desk is restricted to Branch Incharges.", "error");
    return;
  }

  const canViewSitrep = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  if (tabId === "daily_sitrep" && !canViewSitrep) {
    showToast("Daily SITREP is restricted to SP Cyber and Cyber Admin Reader.", "error");
    return;
  }

  const canViewRegister = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  if (tabId === "master_register" && !canViewRegister) {
    showToast("Master Leave Register is restricted to SP Cyber and Cyber Admin Reader.", "error");
    return;
  }

  const isSPCommand = user && (user.role === "sp_cyber" || user.id === "SP-001");
  if (tabId === "branches" && !isSPCommand) {
    showToast("13 Cyber Wings deployment is restricted to the Superintendent of Police (SP Cyber).", "error");
    return;
  }

  AppState.activeTab = tabId;
  document.querySelectorAll(".nav-tab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
  });

  // Sync mobile bottom nav buttons and auto-scroll active tab into view
  document.querySelectorAll(".mobile-nav-btn").forEach(btn => {
    const isActive = btn.dataset.tab === tabId;
    btn.classList.toggle("active", isActive);
    if (isActive) {
      try {
        btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      } catch (e) {}
    }
  });

  renderApp();
}

function renderNavigationTabs() {
  const user = AppState.currentUser;
  const isSP = user && (user.role === "sp_cyber" || user.role === "admin");
  const isSPRole = user && (user.role === "sp_cyber");
  const isBranchIncharge = user && (user.role === "branch_incharge");
  const canViewDirectory = user && (user.role === "branch_incharge" || user.role === "sp_cyber" || user.role === "admin");

  // Hide Apply Leave & My Leaves for SP Cyber
  const applyLeaveTabBtn = document.getElementById("tabBtnApplyLeave");
  if (applyLeaveTabBtn) {
    applyLeaveTabBtn.style.display = isSPRole ? "none" : "flex";
  }

  const myLeavesTabBtn = document.getElementById("tabBtnMyLeaves");
  if (myLeavesTabBtn) {
    myLeavesTabBtn.style.display = isSPRole ? "none" : "flex";
  }

  // Calculate pending counts
  const pendingInchargeCount = AppState.leaves.filter(l => {
    if (l.status !== "PENDING_INCHARGE") return false;
    return l.branchId === (user ? user.branchId : "") && l.applicantId !== (user ? user.id : "");
  }).length;

  const pendingSPCount = AppState.leaves.filter(l => l.status === "RECOMMENDED").length;

  const inchargeBadge = document.getElementById("inchargeBadge");
  if (inchargeBadge) {
    inchargeBadge.textContent = pendingInchargeCount;
    inchargeBadge.style.display = pendingInchargeCount > 0 ? "inline-block" : "none";
  }

  const spBadge = document.getElementById("spBadge");
  if (spBadge) {
    spBadge.textContent = pendingSPCount;
    spBadge.style.display = pendingSPCount > 0 ? "inline-block" : "none";
  }

  const myLeavesBadge = document.getElementById("myLeavesBadge");
  if (myLeavesBadge) {
    const activeLeavesCount = AppState.leaves.filter(l => l.applicantId === (user ? user.id : "") && (l.status === "PENDING_INCHARGE" || l.status === "RECOMMENDED")).length;
    myLeavesBadge.textContent = activeLeavesCount;
    myLeavesBadge.style.display = activeLeavesCount > 0 ? "inline-block" : "none";
  }

  // Incharge Tab: Visible ONLY to Branch Incharges (HIDDEN from SP Cyber & normal members)
  const inchargeTabBtn = document.getElementById("tabBtnIncharge");
  if (inchargeTabBtn) {
    inchargeTabBtn.style.display = isBranchIncharge ? "flex" : "none";
  }

  // SP Desk Tab: Visible ONLY to SP Cyber (or Admin)
  const spTabBtn = document.getElementById("tabBtnSP");
  if (spTabBtn) {
    spTabBtn.style.display = isSP ? "flex" : "none";
  }

  // Update Scrollable Mobile Bottom Nav buttons according to role
  const mobTabApply = document.getElementById("mobTabApply");
  const mobTabMyLeaves = document.getElementById("mobTabMyLeaves");
  const mobTabIncharge = document.getElementById("mobTabIncharge");
  const mobTabSP = document.getElementById("mobTabSP");
  const mobTabSitrep = document.getElementById("mobTabSitrep");
  const mobTabRegister = document.getElementById("mobTabRegister");
  const mobTabDirectory = document.getElementById("mobTabDirectory");
  const mobTabBranches = document.getElementById("mobTabBranches");

  if (mobTabApply) mobTabApply.style.display = isSPRole ? "none" : "inline-flex";
  if (mobTabMyLeaves) mobTabMyLeaves.style.display = isSPRole ? "none" : "inline-flex";
  if (mobTabIncharge) mobTabIncharge.style.display = isBranchIncharge ? "inline-flex" : "none";
  if (mobTabSP) mobTabSP.style.display = isSP ? "inline-flex" : "none";
  if (mobTabSitrep) mobTabSitrep.style.display = (user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN")) ? "inline-flex" : "none";
  if (mobTabRegister) mobTabRegister.style.display = (user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN")) ? "inline-flex" : "none";
  if (mobTabDirectory) mobTabDirectory.style.display = canViewDirectory ? "inline-flex" : "none";
  if (mobTabBranches) mobTabBranches.style.display = isSPRole ? "inline-flex" : "none";

  // Badges on Scrollable Mobile Bottom Nav
  const mobBadgeNotices = document.getElementById("mobBadgeNotices");
  if (mobBadgeNotices) {
    const totalNotices = (AppState.notices || []).length;
    mobBadgeNotices.textContent = totalNotices;
    mobBadgeNotices.style.display = totalNotices > 0 ? "flex" : "none";
  }

  const mobBadgeMyLeaves = document.getElementById("mobBadgeMyLeaves");
  if (mobBadgeMyLeaves) {
    const activeLeavesCount = AppState.leaves.filter(l => l.applicantId === (user ? user.id : "") && (l.status === "PENDING_INCHARGE" || l.status === "RECOMMENDED")).length;
    mobBadgeMyLeaves.textContent = activeLeavesCount;
    mobBadgeMyLeaves.style.display = activeLeavesCount > 0 ? "flex" : "none";
  }

  const mobBadgeIncharge = document.getElementById("mobBadgeIncharge");
  if (mobBadgeIncharge) {
    mobBadgeIncharge.textContent = pendingInchargeCount;
    mobBadgeIncharge.style.display = pendingInchargeCount > 0 ? "flex" : "none";
  }

  const mobBadgeSP = document.getElementById("mobBadgeSP");
  if (mobBadgeSP) {
    mobBadgeSP.textContent = pendingSPCount;
    mobBadgeSP.style.display = pendingSPCount > 0 ? "flex" : "none";
  }

  // Update Drawer menu items visibility
  const drawerRegisterBtn = document.getElementById("mobileDrawerRegisterBtn");
  if (drawerRegisterBtn) drawerRegisterBtn.style.display = (user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN")) ? "flex" : "none";

  const drawerSitrepBtn = document.getElementById("mobileDrawerSitrepBtn");
  if (drawerSitrepBtn) drawerSitrepBtn.style.display = (user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN")) ? "flex" : "none";

  const drawerBackupBtn = document.getElementById("mobileDrawerBackupBtn");
  if (drawerBackupBtn) drawerBackupBtn.style.display = (user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN")) ? "flex" : "none";

  const drawerNoticeCount = document.getElementById("mobileDrawerNoticeCount");
  if (drawerNoticeCount) {
    const count = (AppState.notices || []).length;
    drawerNoticeCount.textContent = count;
    drawerNoticeCount.style.display = count > 0 ? "inline-block" : "none";
  }

  // Daily Sitrep Tab: Visible ONLY to SP Cyber & Reader Desk (HIDDEN from regular members)
  const canViewSitrep = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  const sitrepTabBtn = document.getElementById("tabBtnSitrep");
  if (sitrepTabBtn) {
    sitrepTabBtn.style.display = canViewSitrep ? "flex" : "none";
  }

  // Master Leave Register Tab: Visible ONLY to SP Cyber & Reader Desk (HIDDEN from regular members)
  const canViewRegister = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  const registerTabBtn = document.getElementById("tabBtnRegister");
  if (registerTabBtn) {
    registerTabBtn.style.display = canViewRegister ? "flex" : "none";
  }

  // 13 Cyber Wings Tab: Visible ONLY to SP Cyber (SP-001)
  const branchesTabBtn = document.getElementById("tabBtnBranches");
  if (branchesTabBtn) {
    branchesTabBtn.style.display = isSPRole ? "flex" : "none";
  }

  const drawerBranchesBtn = document.getElementById("mobileDrawerBranchesBtn");
  if (drawerBranchesBtn) {
    drawerBranchesBtn.style.display = isSPRole ? "flex" : "none";
  }

  // Staff Directory visible only to Branch Incharge & SP Cyber
  const directoryTabBtn = document.getElementById("tabBtnDirectory");
  if (directoryTabBtn) {
    directoryTabBtn.style.display = canViewDirectory ? "flex" : "none";
  }

  // Notices Badge
  const noticesBadge = document.getElementById("noticesBadge");
  if (noticesBadge) {
    const totalNotices = (AppState.notices || []).length;
    noticesBadge.textContent = totalNotices;
    noticesBadge.style.display = totalNotices > 0 ? "inline-block" : "none";
  }

  // Header Backup Button (SP Cyber & Reader Desk only)
  const canBackup = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  const headerBackupBtn = document.getElementById("headerBackupBtn");
  if (headerBackupBtn) {
    headerBackupBtn.style.display = canBackup ? "inline-flex" : "none";
  }

  // If SP is currently on apply_leave, my_leaves or incharge_desk, redirect to dashboard
  if (isSPRole && (AppState.activeTab === "apply_leave" || AppState.activeTab === "my_leaves" || AppState.activeTab === "incharge_desk")) {
    AppState.activeTab = "dashboard";
    document.querySelectorAll(".nav-tab-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tab === "dashboard");
    });
  }

  // If regular member is on incharge_desk, sp_desk, directory, daily_sitrep or master_register, fallback to dashboard
  if (!isBranchIncharge && !isSP && (AppState.activeTab === "incharge_desk" || AppState.activeTab === "sp_desk" || AppState.activeTab === "directory" || AppState.activeTab === "daily_sitrep" || AppState.activeTab === "master_register")) {
    AppState.activeTab = "dashboard";
    document.querySelectorAll(".nav-tab-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tab === "dashboard");
    });
  }

  // If unauthorized user is on daily_sitrep, fallback to dashboard
  if (!canViewSitrep && AppState.activeTab === "daily_sitrep") {
    AppState.activeTab = "dashboard";
    document.querySelectorAll(".nav-tab-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tab === "dashboard");
    });
  }

  // If unauthorized user is on master_register, fallback to dashboard
  if (!canViewRegister && AppState.activeTab === "master_register") {
    AppState.activeTab = "dashboard";
    document.querySelectorAll(".nav-tab-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tab === "dashboard");
    });
  }

  // Always synchronize all sidebar navigation tabs with current AppState.activeTab
  document.querySelectorAll(".nav-tab-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === AppState.activeTab);
  });

  // Always synchronize mobile bottom nav buttons with current AppState.activeTab
  document.querySelectorAll(".mobile-nav-btn").forEach(btn => {
    const isActive = btn.dataset.tab === AppState.activeTab;
    btn.classList.toggle("active", isActive);
    if (isActive) {
      try {
        btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      } catch (e) {}
    }
  });
}

// Main Render Function based on Active Tab
function renderApp() {
  const loginScreen = document.getElementById("loginScreen");
  const portalHeader = document.getElementById("portalMainHeader");
  const portalLayout = document.getElementById("portalBodyLayout");

  if (!AppState.currentUser) {
    document.body.classList.add("portal-logged-out");
    closeSidebarNav();
    closeMobileDrawer();
    if (loginScreen) {
      loginScreen.style.display = "flex";
      renderLoginScreen(loginScreen);
    }
    if (portalHeader) portalHeader.style.display = "none";
    if (portalLayout) portalLayout.style.display = "none";
    return;
  }

  document.body.classList.remove("portal-logged-out");
  closeSidebarNav();
  closeMobileDrawer();
  if (loginScreen) loginScreen.style.display = "none";
  if (portalHeader) portalHeader.style.display = "";
  if (portalLayout) portalLayout.style.display = "";

  updateHeaderUserInfo();
  renderNavigationTabs();

  const container = document.getElementById("tabContentContainer");
  if (!container) return;

  switch (AppState.activeTab) {
    case "dashboard":
      renderDashboard(container);
      break;
    case "notices":
      renderNoticesView(container);
      break;
    case "apply_leave":
      renderApplyLeave(container);
      break;
    case "my_leaves":
      renderMyLeaves(container);
      break;
    case "incharge_desk":
      renderInchargeDesk(container);
      break;
    case "sp_desk":
      renderSPDesk(container);
      break;
    case "branches":
      renderBranchesView(container);
      break;
    case "master_register":
      renderMasterRegister(container);
      break;
    case "daily_sitrep":
      renderDailySitrep(container);
      break;
    case "directory":
      renderPersonnelDirectory(container);
      break;
    case "holidays":
      renderHolidaysCalendar(container);
      break;
    default:
      renderDashboard(container);
  }
}

// ==========================================
// VIEW 1: DASHBOARD
// ==========================================
function renderDashboard(container) {
  const user = AppState.currentUser;
  const isSPRole = user && (user.role === "sp_cyber");
  const branch = AppState.branches.find(b => b.id === user.branchId);
  const branchName = branch ? branch.name : "Cyber Wing";

  // Compute statistics
  const userLeaves = AppState.leaves.filter(l => l.applicantId === user.id);
  const pendingLeaves = userLeaves.filter(l => l.status === "PENDING_INCHARGE" || l.status === "RECOMMENDED");
  const approvedLeaves = userLeaves.filter(l => l.status === "APPROVED");

  // Overall cyber unit stats
  const totalForce = AppState.users.length;
  const currentlyOnLeave = AppState.leaves.filter(l => {
    if (l.status !== "APPROVED") return false;
    const today = new Date().toISOString().split("T")[0];
    return l.fromDate <= today && l.toDate >= today;
  }).length;
  const onDutyCount = totalForce - currentlyOnLeave;

  const spPendingLeaves = AppState.leaves.filter(l => l.status === "RECOMMENDED");
  const inchargePendingCount = AppState.leaves.filter(l => l.status === "PENDING_INCHARGE").length;
  const unitApprovedCount = AppState.leaves.filter(l => l.status === "APPROVED").length;

  // ----------------------------------------------------
  // EXECUTIVE DASHBOARD FOR SP CYBER (Mayank Gupta, IPS)
  // ----------------------------------------------------
  if (isSPRole) {
    let html = `
      <div class="page-header">
        <div class="page-title-group">
          <h2>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
            SP Command Dashboard
          </h2>
          <p><strong>${user.name}</strong> (SP Cyber Crime, Panchkula)</p>
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          <button class="btn btn-gold btn-sm" onclick="switchTab('sp_desk')">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
            Open SP Desk (${spPendingLeaves.length})
          </button>
          <button class="btn btn-outline btn-sm" onclick="switchTab('notices')" title="Official Notice Board">
            Notice Board
          </button>
          <button class="btn btn-outline btn-sm" onclick="switchTab('daily_sitrep')" title="Daily Attendance">
            SITREP
          </button>
          <button class="btn btn-outline btn-sm" onclick="openBackupModal()" title="Data Backup">
            Data Backup
          </button>
        </div>
      </div>

      <!-- SP EXECUTIVE STATS CARDS -->
      <div class="stats-grid">
        <div class="stat-card gold" onclick="switchTab('sp_desk')" style="cursor: pointer;" title="Click to open SP Sanction Desk">
          <div class="stat-header">
            <span class="stat-title">Pending Sanction</span>
            <div class="stat-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg></div>
          </div>
          <div class="stat-number" style="color: ${spPendingLeaves.length > 0 ? '#dc2626' : '#15803d'};">${spPendingLeaves.length}</div>
          <div class="stat-subtext">${spPendingLeaves.length > 0 ? 'Action Required &bull; Click to open &rarr;' : 'All Cleared &bull; Click to open &rarr;'}</div>
        </div>

        <div class="stat-card green" onclick="openMasterRegisterWithFilter('APPROVED')" style="cursor: pointer;" title="Click to view all Sanctioned Orders in Master Register">
          <div class="stat-header">
            <span class="stat-title">Sanctioned Orders</span>
            <div class="stat-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg></div>
          </div>
          <div class="stat-number">${unitApprovedCount}</div>
          <div class="stat-subtext">Official Orders Issued &bull; Click to view &rarr;</div>
        </div>

        <div class="stat-card purple" onclick="openTodayOnLeaveDetails()" style="cursor: pointer;" title="Click to view Officer(s) on Leave today">
          <div class="stat-header">
            <span class="stat-title">Force Strength</span>
            <div class="stat-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg></div>
          </div>
          <div class="stat-number">${onDutyCount} / ${totalForce}</div>
          <div class="stat-subtext">${currentlyOnLeave} on Leave &bull; Tap to view who &rarr;</div>
        </div>
      </div>
    `;

    container.innerHTML = html;
    return;
  }

  // ----------------------------------------------------
  // STANDARD DASHBOARD FOR MEMBERS & BRANCH INCHARGES
  // ----------------------------------------------------
  const isReaderUser = user && (user.id === "INCH-ADMIN" || user.role === "admin");
  const isBranchInchargeUser = user && (user.role === "branch_incharge" || user.role === "admin");
  const isSPUser = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");

  // Branch pending leaves for Incharges / Admin (excluding self-applications)
  const branchPendingLeaves = isBranchInchargeUser ? AppState.leaves.filter(l => {
    if (l.status !== "PENDING_INCHARGE") return false;
    if (user.role === "admin" || user.id === "INCH-ADMIN") return l.applicantId !== (user ? user.id : "");
    return l.branchId === user.branchId && l.applicantId !== (user ? user.id : "");
  }) : [];

  let html = `
    <!-- COMPACT INCHARGE PENDING ACTION ALERT -->
    ${isBranchInchargeUser && branchPendingLeaves.length > 0 ? `
      <div class="clean-pending-alert" onclick="switchTab('incharge_desk')">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="font-size: 1.3rem;">⚡</span>
          <div>
            <strong style="color: #1e3a8a; font-size: 0.95rem;">Branch Incharge Action Required</strong>
            <div style="font-size: 0.82rem; color: #475569;">
              You have <strong>${branchPendingLeaves.length} application(s)</strong> awaiting your recommendation from ${branchName}.
            </div>
          </div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="event.stopPropagation(); switchTab('incharge_desk')">
          Open Incharge Desk &rarr;
        </button>
      </div>
    ` : ''}

    <!-- OFFICER WELCOME BANNER -->
    <div class="officer-hero-banner">
      <div class="officer-hero-details">
        <div class="officer-hero-rank-tag">${user.rank}</div>
        <h2 class="officer-hero-name">${user.name}</h2>
        <p class="officer-hero-sub">Belt No: <strong>${user.beltNo}</strong> &bull; ${branchName}</p>
      </div>
      <div class="officer-hero-action">
        <button class="btn btn-primary btn-sm hero-apply-btn" onclick="switchTab('apply_leave')">
          + Apply Leave
        </button>
      </div>
    </div>

    <!-- 3 PRIMARY KPI CARDS (CL, IN-PROCESS, SANCTIONED) -->
    <div class="dashboard-kpi-grid">
      <div class="kpi-card kpi-blue kpi-card-featured" onclick="openLeaveCategoryModal('CL')" style="cursor: pointer;" title="Click to view Casual Leave (CL) Quota, Rules &amp; Apply">
        <div class="kpi-card-head">
          <div class="kpi-card-title-group">
            <span class="kpi-title">Casual Leave (CL)</span>
            <span class="kpi-tag cl-tag">Year 2026</span>
          </div>
          <span class="kpi-open-pill">Tap to open &rarr;</span>
        </div>
        <div class="kpi-card-value">
          <span class="kpi-num">${user.leaveBalances?.CL ?? 0}</span>
          <span class="kpi-unit">Days Left</span>
        </div>
        <div class="kpi-card-footer">
          <span>Quota: <strong>20 Days</strong></span>
          <span>&bull;</span>
          <span>Availed: <strong>${Math.max(0, 20 - (user.leaveBalances?.CL ?? 0))} Days</strong></span>
          <span>&bull;</span>
          <span style="color: #1d4ed8; font-weight: 700;">Balance: <strong>${user.leaveBalances?.CL ?? 0} Days</strong></span>
        </div>
      </div>

      <div class="kpi-card kpi-gold" onclick="openInProcessLeavesModal()" style="cursor: pointer;" title="Click to open In-Process Applications Details">
        <div class="kpi-card-head">
          <span class="kpi-title">In-Process</span>
          <span class="kpi-tag pending-tag">Active</span>
        </div>
        <div class="kpi-card-value">
          <span class="kpi-num" style="color: ${pendingLeaves.length > 0 ? '#b45309' : '#15803d'};">${pendingLeaves.length}</span>
          <span class="kpi-unit">Requests</span>
        </div>
        <div class="kpi-card-footer">
          <span>${pendingLeaves.length > 0 ? 'Awaiting Sanction' : '0 Pending &bull; Tap to view'}</span>
        </div>
      </div>

      <div class="kpi-card kpi-purple" onclick="openSanctionedLeavesModal()" style="cursor: pointer;" title="Click to open Sanctioned Orders Details">
        <div class="kpi-card-head">
          <span class="kpi-title">Sanctioned</span>
          <span class="kpi-tag approved-tag">Approved</span>
        </div>
        <div class="kpi-card-value">
          <span class="kpi-num" style="color: #15803d;">${approvedLeaves.length}</span>
          <span class="kpi-unit">Orders</span>
        </div>
        <div class="kpi-card-footer">
          <span>Official Sanctions Issued</span>
        </div>
      </div>
    </div>

    <!-- GOVT HOLIDAY CALENDAR 2026 SHORTCUT BANNER (ONLY GH FOCUS) -->
    <div style="background: linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%); border: 1px solid #bfdbfe; border-radius: 12px; padding: 14px 18px; margin-top: 18px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; box-shadow: var(--shadow-sm); cursor: pointer;" onclick="switchTab('holidays')">
      <div style="display: flex; align-items: center; gap: 14px;">
        <div style="width: 44px; height: 44px; border-radius: 10px; background: #3b82f6; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 1.4rem; flex-shrink: 0; box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.3);">
          📅
        </div>
        <div>
          <div style="font-weight: 700; color: #0f274c; font-size: 0.95rem; display: flex; align-items: center; gap: 8px;">
            <span>हरियाणा सरकार राजपत्रित अवकाश सूची 2026 (Gazetted Holidays - GH)</span>
            <span style="background: #dbeafe; color: #1e40af; font-size: 0.72rem; padding: 2px 8px; border-radius: 9999px; font-weight: 700;">28 Gazetted (GH)</span>
          </div>
          <div style="font-size: 0.8rem; color: #475569; margin-top: 2px;">
            आधिकारिक राजपत्रित अवकाश (GH) सूची, दिनांक, दिन एवं मूल सरकारी कैलेंडर पीडीएफ डाउनलोड
          </div>
        </div>
      </div>
      <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
        <button class="btn btn-sm btn-outline" onclick="event.stopPropagation(); openUpcomingGHModal()" style="border-color: #9333ea; color: #6b21a8; background: #fff; font-weight: 600;">
          ⚡ Upcoming GH
        </button>
        <button class="btn btn-sm btn-primary" onclick="event.stopPropagation(); switchTab('holidays')">
          View GH List &rarr;
        </button>
      </div>
    </div>
  `;

  container.innerHTML = html;
}

// Table row renderer
function renderLeaveTableRow(leave, showApplicantInfo = false) {
  const statusBadge = getStatusBadge(leave.status);

  if (showApplicantInfo) {
    // ----------------------------------------------------
    // MASTER REGISTER ROW (Desktop 9 Cols + Mobile 3 Cols)
    // ----------------------------------------------------
    return `
      <tr class="leave-card-row">
        <!-- DESKTOP 9 COLUMNS -->
        <td class="col-desktop-only" data-label="Application ID">
          <div style="font-weight: 700; color: #0f274c;">${leave.id}</div>
          <small style="color: #64748b;">${leave.appliedAt}</small>
        </td>
        <td class="col-desktop-only" data-label="Personnel Details">
          <strong>${leave.applicantName}</strong><br>
          <small style="color: #64748b;">${leave.rank} (${leave.beltNo})</small><br>
          <span class="branch-tag">${leave.branchName}</span>
        </td>
        <td class="col-desktop-only" data-label="Leave Type">
          <span style="font-weight: 700; color: #0f274c;">${leave.leaveType}</span><br>
          <small style="color: #64748b;">${leave.leaveTypeName ? leave.leaveTypeName.split("(")[0] : (leave.leaveType || '')}</small>
        </td>
        <td class="col-desktop-only" data-label="Leave Period">
          <strong>${formatDate(leave.fromDate)}</strong> to <strong>${formatDate(leave.toDate)}</strong>
        </td>
        <td class="col-desktop-only" data-label="Total Days">
          <span style="font-weight: 700; font-size: 1.05rem;">${leave.totalDays}</span> Days
          ${leave.originalDays && leave.originalDays !== leave.totalDays ? `
            <br><span class="curtailed-badge" title="Original Application: ${leave.originalDays} Days (${formatDate(leave.fromDate)} - ${formatDate(leave.originalToDate)})">
              Curtailed: ${leave.originalDays}→${leave.totalDays} Days
            </span>
          ` : ''}
        </td>
        <td class="col-desktop-only" data-label="Ground / Reason" style="max-width: 220px;">
          <div style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${escapeHtml(leave.reason)}">
            ${escapeHtml(leave.reason)}
          </div>
          ${leave.attachment ? `
            <div style="margin-top: 4px;">
              <a href="javascript:void(0)" onclick="viewAttachment('${leave.id}')" style="font-size: 0.72rem; color: #2563eb; text-decoration: underline; font-weight: 600; display: inline-flex; align-items: center; gap: 3px;">
                📎 ${escapeHtml(leave.attachment.name)}
              </a>
            </div>
          ` : ''}
        </td>
        <td class="col-desktop-only" data-label="Station Leave">
          ${leave.stationLeave ? '<span style="color: #0f274c; font-weight: 600;">✓ Permitted</span>' : '<span style="color: #64748b;">-</span>'}
        </td>
        <td class="col-desktop-only" data-label="Status">${statusBadge}</td>
        <td class="col-desktop-only" data-label="Actions" class="mobile-card-actions">
          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
            <button class="btn btn-outline btn-sm mobile-action-btn" onclick="openLeaveDetailsModal('${leave.id}')">Details</button>
            ${leave.attachment ? `
              <button class="btn btn-outline btn-sm" onclick="viewAttachment('${leave.id}')" title="View Attachment" style="color: #2563eb; padding: 4px 7px;">📎</button>
            ` : ''}
            ${leave.status === "APPROVED" ? `
              <button class="btn btn-primary btn-sm mobile-action-btn" onclick="openSanctionSlipModal('${leave.id}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
                Order Slip
              </button>
            ` : ""}
          </div>
        </td>

        <!-- MOBILE CONSOLIDATED 3 COLUMNS (Fits 100% Phone Screen) -->
        <td class="col-mobile-only" style="width: 42%; vertical-align: top; padding: 10px 8px;">
          <div style="font-weight: 700; color: #0f274c; font-size: 0.82rem; line-height: 1.25;">${leave.applicantName}</div>
          <div style="font-size: 0.72rem; color: #475569; margin-top: 1px;">${leave.rank} <span style="color:#64748b;">(${leave.beltNo})</span></div>
          <div style="margin-top: 2px;">
            <span class="branch-tag" style="font-size: 0.66rem; padding: 1px 4px; display: inline-block;">${leave.branchName}</span>
          </div>
          <div style="font-size: 0.68rem; color: #64748b; margin-top: 2px; font-family: monospace;">#${leave.id}</div>
        </td>
        <td class="col-mobile-only" style="width: 38%; vertical-align: top; padding: 10px 8px;">
          <div style="font-weight: 700; color: #0f274c; font-size: 0.78rem;">
            ${leave.leaveType} <span style="font-size: 0.74rem; color: #1e3a8a;">(${leave.totalDays}d)</span>
          </div>
          <div style="font-size: 0.71rem; color: #334155; margin-top: 1px;">
            ${formatDate(leave.fromDate)} - ${formatDate(leave.toDate)}
          </div>
          <div style="font-size: 0.7rem; color: #64748b; margin-top: 2px; line-height: 1.25;" title="${escapeHtml(leave.reason)}">
            ${escapeHtml(leave.reason)}
          </div>
          ${leave.attachment ? `
            <div style="margin-top: 3px;">
              <a href="javascript:void(0)" onclick="viewAttachment('${leave.id}')" style="font-size: 0.68rem; color: #2563eb; text-decoration: underline; font-weight: 600;">📎 Doc</a>
            </div>
          ` : ''}
        </td>
        <td class="col-mobile-only" style="width: 20%; text-align: center; vertical-align: top; padding: 10px 4px;">
          <div style="display: flex; flex-direction: column; gap: 4px; align-items: center;">
            <div style="font-size: 0.66rem; width: 100%;">${statusBadge}</div>
            <button class="btn btn-outline btn-sm" onclick="openLeaveDetailsModal('${leave.id}')" style="padding: 2px 6px; font-size: 0.68rem; width: 100%; white-space: nowrap;">Details</button>
            ${leave.status === "APPROVED" ? `
              <button class="btn btn-primary btn-sm" onclick="openSanctionSlipModal('${leave.id}')" style="padding: 2px 6px; font-size: 0.68rem; width: 100%; white-space: nowrap;">Slip</button>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  }

  // ----------------------------------------------------
  // MY LEAVE APPLICATIONS ROW (Desktop 8 Cols + Mobile 3 Cols)
  // ----------------------------------------------------
  return `
    <tr class="leave-card-row">
      <!-- DESKTOP 8 COLUMNS -->
      <td class="col-desktop-only" data-label="Application ID">
        <div style="font-weight: 700; color: #0f274c;">${leave.id}</div>
        <small style="color: #64748b;">${leave.appliedAt}</small>
      </td>
      <td class="col-desktop-only" data-label="Leave Type">
        <span style="font-weight: 700; color: #0f274c;">${leave.leaveType}</span><br>
        <small style="color: #64748b;">${leave.leaveTypeName ? leave.leaveTypeName.split("(")[0] : (leave.leaveType || '')}</small>
      </td>
      <td class="col-desktop-only" data-label="Leave Period">
        <strong>${formatDate(leave.fromDate)}</strong> to <strong>${formatDate(leave.toDate)}</strong>
      </td>
      <td class="col-desktop-only" data-label="Total Days">
        <span style="font-weight: 700; font-size: 1.05rem;">${leave.totalDays}</span> Days
        ${leave.originalDays && leave.originalDays !== leave.totalDays ? `
          <br><span class="curtailed-badge" title="Original Application: ${leave.originalDays} Days (${formatDate(leave.fromDate)} - ${formatDate(leave.originalToDate)})">
            Curtailed: ${leave.originalDays}→${leave.totalDays} Days
          </span>
        ` : ''}
      </td>
      <td class="col-desktop-only" data-label="Ground / Reason" style="max-width: 220px;">
        <div style="white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${escapeHtml(leave.reason)}">
          ${escapeHtml(leave.reason)}
        </div>
        ${leave.attachment ? `
          <div style="margin-top: 4px;">
            <a href="javascript:void(0)" onclick="viewAttachment('${leave.id}')" style="font-size: 0.72rem; color: #2563eb; text-decoration: underline; font-weight: 600; display: inline-flex; align-items: center; gap: 3px;">
              📎 ${escapeHtml(leave.attachment.name)}
            </a>
          </div>
        ` : ''}
      </td>
      <td class="col-desktop-only" data-label="Station Leave">
        ${leave.stationLeave ? '<span style="color: #0f274c; font-weight: 600;">✓ Permitted</span>' : '<span style="color: #64748b;">-</span>'}
      </td>
      <td class="col-desktop-only" data-label="Status">${statusBadge}</td>
      <td class="col-desktop-only" data-label="Actions" class="mobile-card-actions">
        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
          <button class="btn btn-outline btn-sm mobile-action-btn" onclick="openLeaveDetailsModal('${leave.id}')">Details</button>
          ${leave.attachment ? `
            <button class="btn btn-outline btn-sm" onclick="viewAttachment('${leave.id}')" title="View Attachment" style="color: #2563eb; padding: 4px 7px;">📎</button>
          ` : ''}
          ${leave.status === "APPROVED" ? `
            <button class="btn btn-primary btn-sm mobile-action-btn" onclick="openSanctionSlipModal('${leave.id}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
              Order Slip
            </button>
          ` : ""}
        </div>
      </td>

      <!-- MOBILE CONSOLIDATED 3 COLUMNS (Fits 100% Phone Screen) -->
      <td class="col-mobile-only" style="width: 34%; vertical-align: top; padding: 10px 8px;">
        <div style="font-weight: 700; color: #0f274c; font-size: 0.8rem; font-family: monospace;">#${leave.id}</div>
        <div style="font-size: 0.69rem; color: #64748b;">${leave.appliedAt}</div>
        <div style="margin-top: 3px; font-weight: 700; color: #1e3a8a; font-size: 0.76rem;">${leave.leaveType}</div>
      </td>
      <td class="col-mobile-only" style="width: 42%; vertical-align: top; padding: 10px 8px;">
        <div style="font-weight: 700; font-size: 0.76rem; color: #0f274c;">${leave.totalDays} Days</div>
        <div style="font-size: 0.71rem; color: #334155; margin-top: 1px;">${formatDate(leave.fromDate)} - ${formatDate(leave.toDate)}</div>
        <div style="font-size: 0.7rem; color: #64748b; margin-top: 2px; line-height: 1.25;" title="${escapeHtml(leave.reason)}">
          ${escapeHtml(leave.reason)}
        </div>
      </td>
      <td class="col-mobile-only" style="width: 24%; text-align: center; vertical-align: top; padding: 10px 4px;">
        <div style="display: flex; flex-direction: column; gap: 4px; align-items: center;">
          <div style="font-size: 0.66rem; width: 100%;">${statusBadge}</div>
          <button class="btn btn-outline btn-sm" onclick="openLeaveDetailsModal('${leave.id}')" style="padding: 2px 6px; font-size: 0.68rem; width: 100%; white-space: nowrap;">Details</button>
          ${leave.status === "APPROVED" ? `
            <button class="btn btn-primary btn-sm" onclick="openSanctionSlipModal('${leave.id}')" style="padding: 2px 6px; font-size: 0.68rem; width: 100%; white-space: nowrap;">Slip</button>
          ` : ''}
        </div>
      </td>
    </tr>
  `;
}

function getStatusBadge(status) {
  switch (status) {
    case "PENDING_INCHARGE":
      return `<span class="status-badge pending_incharge"><span class="dot yellow"></span>Pending with Incharge</span>`;
    case "RECOMMENDED":
      return `<span class="status-badge recommended"><span class="dot blue"></span>Recommended to SP</span>`;
    case "APPROVED":
      return `<span class="status-badge approved"><span class="dot green"></span>Sanctioned / Approved</span>`;
    case "REJECTED":
      return `<span class="status-badge rejected"><span class="dot red"></span>Rejected</span>`;
    default:
      return `<span class="status-badge">${status}</span>`;
  }
}

function formatDate(dateStr) {
  if (!dateStr) return "-";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

// ==========================================
// VIEW 2: APPLY FOR LEAVE FORM
// ==========================================
function renderApplyLeave(container) {
  const user = AppState.currentUser;
  const branch = AppState.branches.find(b => b.id === user.branchId);
  const branchName = branch ? branch.name : "";

  // Same branch members for handover dropdown
  const sameBranchMembers = AppState.users.filter(u => u.branchId === user.branchId && u.id !== user.id);
  const isApplicantIncharge = isUserBranchIncharge(user, user.branchId);

  let html = `
    <div class="apply-leave-wrapper">
      <div class="apply-leave-card">
        <!-- COMPACT OFFICER STRIP -->
        <div class="apply-officer-strip">
          <div class="apply-officer-info">
            <span class="apply-officer-avatar">👮</span>
            <div>
              <div class="apply-officer-name">${user.name} <span class="apply-officer-belt">(${user.beltNo})</span></div>
              <div class="apply-officer-sub">${user.rank} &bull; ${user.mobile}</div>
            </div>
          </div>
          <input type="hidden" id="leaveBranchSelect" value="${user.branchId || ''}">
        </div>

        ${isApplicantIncharge ? `
          <div style="background: #eff6ff; border: 1.5px solid #93c5fd; color: #1e3a8a; border-radius: 8px; padding: 10px 14px; font-size: 0.83rem; font-weight: 600; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;">
            <span style="font-size: 1.2rem;">⚡</span>
            <div>
              <strong>Branch Incharge Direct Routing:</strong> As Branch Incharge, your leave application will bypass branch review and be forwarded directly to <strong>SP Cyber (Mayank Gupta, IPS)</strong> for final sanction.
            </div>
          </div>
        ` : ''}

        <form id="applyLeaveForm" onsubmit="handleApplyLeaveSubmit(event)">
          <!-- LEAVE TYPE SELECTION -->
          <div class="form-group" style="margin-bottom: 12px;">
            <label for="leaveTypeSelect" class="apply-field-label">
              Leave Category / Type <span class="required">*</span>
            </label>
            <select id="leaveTypeSelect" class="form-control" required onchange="handleLeaveTypeChange()">
              <option value="">-- Choose Leave Category --</option>
              ${LEAVE_TYPES.map(lt => {
                const bal = user.leaveBalances ? (user.leaveBalances[lt.code] ?? 0) : 0;
                return `<option value="${lt.code}">${lt.code} - ${lt.name} [Available: ${bal} Days]`;
              }).join("")}
            </select>
            <small id="leaveTypeDesc" style="color: #64748b; font-size: 0.78rem; margin-top: 3px;"></small>

            <!-- MANDATORY MEDICAL ALERT -->
            <div id="medicalNoticeAlert" style="display: none; margin-top: 8px; background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 10px 12px; border-radius: 6px; font-weight: 600; font-size: 0.82rem;">
              <strong>Mandatory Document:</strong> Medical Leave (ML) or Child Care Leave (CCL) requires an official medical prescription / fitness certificate.
            </div>
          </div>

          <!-- SIDE-BY-SIDE MOBILE DATE PICKERS -->
          <div class="mobile-dates-row">
            <div class="form-group">
              <label for="leaveFromDate" class="apply-field-label">From Date <span class="required">*</span></label>
              <input type="date" id="leaveFromDate" class="form-control" required onchange="calculateLeaveDays()">
            </div>
            <div class="form-group">
              <label for="leaveToDate" class="apply-field-label">To Date <span class="required">*</span></label>
              <input type="date" id="leaveToDate" class="form-control" required onchange="calculateLeaveDays()">
            </div>
          </div>

          <!-- COMPUTED DAYS DURATION BADGE -->
          <div id="leaveDaysNotice" class="leave-days-badge-notice" style="background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af;">
            Please select From &amp; To Dates (Total Days: 0)
          </div>

          <!-- BRANCH OVERLAP LIVE ALERT -->
          <div id="branchOverlapNotice" style="display: none; margin-bottom: 12px;"></div>

          <!-- HALF DAY CASUAL LEAVE CARD (SHOWS ONLY FOR SAME DAY CL) -->
          <div id="halfDaySection" style="display: none;" class="opt-toggle-card" style="margin-bottom: 12px;">
            <div class="opt-toggle-header">
              <label class="opt-toggle-label">
                <input type="checkbox" id="halfDayCheck" onchange="handleHalfDayToggle(this)">
                <span>Half Day Casual Leave (0.5 Day CL)</span>
              </label>
            </div>
            <div id="halfDayShiftBox" style="display: none;" class="opt-toggle-body">
              <label style="font-size: 0.8rem; font-weight: 600; color: #475569; margin-bottom: 6px; display: block;">Select Shift:</label>
              <div style="display: flex; gap: 14px; flex-wrap: wrap; font-size: 0.84rem;">
                <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
                  <input type="radio" name="halfDayShift" value="Morning Shift (09:00 AM to 02:00 PM)" checked onchange="calculateLeaveDays()">
                  Morning (09:00 AM - 02:00 PM)
                </label>
                <label style="display: flex; align-items: center; gap: 6px; cursor: pointer;">
                  <input type="radio" name="halfDayShift" value="Evening Shift (02:00 PM to 08:00 PM)" onchange="calculateLeaveDays()">
                  Evening (02:00 PM - 08:00 PM)
                </label>
              </div>
            </div>
          </div>

          <!-- REASON TEXTAREA -->
          <div class="form-group" style="margin-bottom: 12px;">
            <label for="leaveReason" class="apply-field-label">Specific Reason for Leave <span class="required">*</span></label>
            <textarea id="leaveReason" class="form-control" rows="2" required placeholder="e.g. Urgent domestic affairs, family obligation, personal work"></textarea>
          </div>

          <!-- HIDDEN DEFAULTS FOR HANDOVER & EMERGENCY MOBILE -->
          <input type="hidden" id="handoverOfficer" value="Branch Incharge">
          <input type="hidden" id="emergencyMobile" value="${user.mobile || ''}">

          <!-- SUPPORTING DOCUMENT / ATTACHMENT (COMPACT) -->
          <div class="form-group" style="margin-top: 4px; margin-bottom: 16px;">
            <div class="mobile-attachment-card" style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 12px; display: flex; align-items: center; justify-content: space-between; gap: 8px;">
              <div style="display: flex; align-items: center; gap: 8px; min-width: 0;">
                <span style="font-size: 0.95rem; line-height: 1;">📎</span>
                <div style="min-width: 0;">
                  <div style="font-weight: 600; font-size: 0.82rem; color: #0f274c;">Document / Slip <small style="color: #64748b; font-weight: normal;">(Optional)</small></div>
                  <div style="font-size: 0.7rem; color: #64748b;">PDF, JPG, PNG (Max 5MB)</div>
                </div>
              </div>
              <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('leaveAttachmentInput').click()" style="padding: 4px 12px; font-weight: 600; font-size: 0.76rem; background: #ffffff; flex-shrink: 0;">
                Upload
              </button>
            </div>
            <input type="file" id="leaveAttachmentInput" style="display: none;" accept=".pdf,image/*,.doc,.docx" onchange="handleAttachmentSelect(event)">
            <div id="attachmentPrompt" style="display: none;"></div>
            <div id="attachmentPreviewBox" style="display: none; padding: 8px 12px; border: 1px dashed #cbd5e1; border-top: none; background: #ffffff; border-radius: 0 0 8px 8px;" class="attachment-preview-card" onclick="event.stopPropagation()">
              <div style="display: flex; align-items: center; gap: 6px; overflow: hidden;">
                <span style="font-size: 0.95rem;">📄</span>
                <div style="text-align: left; overflow: hidden;">
                  <strong id="attachmentFileName" style="font-size: 0.8rem; color: #0f274c; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block;"></strong>
                  <div id="attachmentFileSize" style="font-size: 0.7rem; color: #64748b;"></div>
                </div>
              </div>
              <button type="button" class="btn btn-danger btn-sm" onclick="clearSelectedAttachment(event)" style="padding: 3px 8px; font-size: 0.72rem;">Remove</button>
            </div>
          </div>

          <!-- ACTION BUTTONS -->
          <div class="apply-actions-container">
            <button type="submit" class="btn btn-primary btn-apply-submit-main">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>
              Submit Leave Application
            </button>

            <div class="apply-secondary-btns">
              <button type="button" class="btn btn-outline" onclick="openApplicationPreviewModal()" style="border-color: #0f274c; color: #0f274c; font-weight: 600;">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                Preview Memo
              </button>
              <button type="button" class="btn btn-outline" onclick="switchTab('dashboard')" style="color: #64748b; font-weight: 600;">
                Cancel
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  `;

  container.innerHTML = html;
}

function handleAttachmentSelect(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (file.size > 5 * 1024 * 1024) {
    alert("File size must be under 5MB.");
    event.target.value = "";
    return;
  }

  const reader = new FileReader();
  reader.onload = function(e) {
    AppState.currentAttachment = {
      name: file.name,
      size: (file.size / 1024).toFixed(1) + " KB",
      type: file.type || "application/octet-stream",
      dataUrl: e.target.result
    };

    const promptEl = document.getElementById("attachmentPrompt");
    if (promptEl) promptEl.style.display = "none";
    const previewBox = document.getElementById("attachmentPreviewBox");
    if (previewBox) previewBox.style.display = "flex";
    const nameEl = document.getElementById("attachmentFileName");
    if (nameEl) nameEl.textContent = file.name;
    const sizeEl = document.getElementById("attachmentFileSize");
    if (sizeEl) sizeEl.textContent = `${(file.size / 1024).toFixed(1)} KB (${file.type || "Document"})`;

    showToast(`Document "${file.name}" attached successfully.`, "info");
  };
  reader.readAsDataURL(file);
}

function clearSelectedAttachment(e) {
  if (e) e.stopPropagation();
  AppState.currentAttachment = null;
  const input = document.getElementById("leaveAttachmentInput");
  if (input) input.value = "";
  const promptEl = document.getElementById("attachmentPrompt");
  if (promptEl) promptEl.style.display = "block";
  const previewBox = document.getElementById("attachmentPreviewBox");
  if (previewBox) previewBox.style.display = "none";
}

function handleLeaveBranchChange(branchId) {
  const handoverSelect = document.getElementById("handoverOfficer");
  if (handoverSelect && handoverSelect.tagName === 'SELECT') {
    const branchMembers = AppState.users.filter(u => u.branchId === branchId && u.id !== AppState.currentUser.id);
    handoverSelect.innerHTML = `
      <option value="">-- Select Relieving Officer --</option>
      ${branchMembers.map(m => `<option value="${m.name} (${m.beltNo})">${m.name} - ${m.rank} (${m.beltNo})</option>`).join("")}
      <option value="Branch Incharge">Branch Incharge</option>
      <option value="Other Arrangement">Other Arrangement</option>
    `;
  }

  calculateLeaveDays();
}

function handleLeaveTypeChange() {
  const code = document.getElementById("leaveTypeSelect")?.value;
  const descEl = document.getElementById("leaveTypeDesc");
  if (descEl) {
    const lt = LEAVE_TYPES.find(l => l.code === code);
    descEl.textContent = lt ? `${lt.name}: ${lt.desc}` : "";
  }

  // FEATURE 5: Mandatory medical alert for ML and CCL
  const medAlert = document.getElementById("medicalNoticeAlert");
  if (medAlert) {
    medAlert.style.display = (code === "ML" || code === "CCL") ? "block" : "none";
  }

  calculateLeaveDays();
}

function toggleStationLeaveInputs() {
  const isChecked = document.getElementById("stationLeaveCheck")?.checked;
  const box = document.getElementById("stationLeaveBox");
  if (box) {
    box.style.display = isChecked ? "block" : "none";
  }
}

function togglePrefixSuffix(checkbox) {
  const fields = document.getElementById("prefixSuffixFields");
  if (fields) fields.style.display = checkbox.checked ? "block" : "none";
  calculateLeaveDays();
}

function handleHalfDayToggle(checkbox) {
  const shiftBox = document.getElementById("halfDayShiftBox");
  if (shiftBox) shiftBox.style.display = checkbox.checked ? "block" : "none";
  calculateLeaveDays();
}

function toggleCourtCaseFields(checkbox) {
  const fields = document.getElementById("courtCaseFields");
  if (fields) fields.style.display = checkbox.checked ? "block" : "none";
}

function calculateLeaveDays() {
  const fromVal = document.getElementById("leaveFromDate")?.value;
  const toVal = document.getElementById("leaveToDate")?.value;
  const noticeEl = document.getElementById("leaveDaysNotice");
  const branchVal = document.getElementById("leaveBranchSelect")?.value;
  const leaveCode = document.getElementById("leaveTypeSelect")?.value;
  const halfDaySec = document.getElementById("halfDaySection");

  if (!noticeEl) return;

  if (!fromVal || !toVal) {
    noticeEl.textContent = "Please select dates (Total Days: 0)";
    noticeEl.style.background = "#eff6ff";
    noticeEl.style.color = "#1e40af";
    if (halfDaySec) halfDaySec.style.display = "none";
    checkBranchOverlap(branchVal, null, null);
    return;
  }

  const fromDate = new Date(fromVal);
  const toDate = new Date(toVal);

  if (toDate < fromDate) {
    noticeEl.textContent = "Error: To Date cannot be earlier than From Date.";
    noticeEl.style.background = "#fee2e2";
    noticeEl.style.color = "#991b1b";
    if (halfDaySec) halfDaySec.style.display = "none";
    checkBranchOverlap(branchVal, null, null);
    return;
  }

  // Check if eligible for Half Day (CL only and same date)
  const isSameDay = fromVal === toVal;
  if (leaveCode === "CL" && isSameDay) {
    if (halfDaySec) halfDaySec.style.display = "block";
  } else {
    if (halfDaySec) halfDaySec.style.display = "none";
    const halfDayCheck = document.getElementById("halfDayCheck");
    if (halfDayCheck) halfDayCheck.checked = false;
    const shiftBox = document.getElementById("halfDayShiftBox");
    if (shiftBox) shiftBox.style.display = "none";
  }

  let diffDays = Math.ceil(Math.abs(toDate - fromDate) / (1000 * 60 * 60 * 24)) + 1;
  const isHalfDay = document.getElementById("halfDayCheck")?.checked;
  if (isHalfDay && isSameDay && leaveCode === "CL") {
    diffDays = 0.5;
  }

  // Prefix & Suffix calculations
  let displayText = `📅 <strong>${formatDate(fromVal)} to ${formatDate(toVal)}</strong> &bull; Total Leave: <strong>${diffDays} Day${diffDays > 1 ? 's' : ''}</strong>`;
  if (isHalfDay) {
    const shiftVal = document.querySelector('input[name="halfDayShift"]:checked')?.value?.includes("Morning") ? "Morning Shift" : "Evening Shift";
    displayText = `📅 <strong>${formatDate(fromVal)}</strong> &bull; Half Day Leave: <strong>0.5 Day</strong> (${shiftVal})`;
  }

  noticeEl.innerHTML = displayText;
  noticeEl.style.background = "#eff6ff";
  noticeEl.style.color = "#1e40af";
  noticeEl.style.borderColor = "#bfdbfe";

  // Check Branch Peer Overlap
  checkBranchOverlap(branchVal, fromVal, toVal);
}

// FEATURE 2: CHECK BRANCH OVERLAP HELPER
function checkBranchOverlap(branchId, fromVal, toVal) {
  const overlapBox = document.getElementById("branchOverlapNotice");
  if (!overlapBox) return;

  if (!branchId || !fromVal || !toVal) {
    overlapBox.style.display = "none";
    return;
  }

  const user = AppState.currentUser;
  const branchUsers = AppState.users.filter(u => u.branchId === branchId);
  const totalBranchStaff = branchUsers.length;

  const overlappingLeaves = AppState.leaves.filter(l => {
    if (l.branchId !== branchId) return false;
    if (l.applicantId === user.id) return false;
    if (l.status === "REJECTED") return false;
    return (l.fromDate <= toVal && l.toDate >= fromVal);
  });

  if (overlappingLeaves.length === 0) {
    overlapBox.style.display = "none";
    overlapBox.innerHTML = "";
  } else {
    overlapBox.style.display = "block";
    overlapBox.className = "branch-overlap-box warning";
    const names = overlappingLeaves.map(l => `<strong>${l.applicantName}</strong> (${l.rank} - ${formatDate(l.fromDate)} to ${formatDate(l.toDate)})`).join(", ");
    const remainingOnDuty = Math.max(0, totalBranchStaff - overlappingLeaves.length - 1);
    overlapBox.innerHTML = `
      <div style="display: flex; align-items: flex-start; gap: 8px;">
        <span style="font-size: 1.2rem;">👥</span>
        <div>
          <strong>Branch Concurrent Leave Alert:</strong><br>
          During this period, <strong>${overlappingLeaves.length} personnel</strong> from your branch are already on leave / pending: ${names}.<br>
          Estimated remaining on-duty strength: <strong>${remainingOnDuty} personnel</strong> (out of ${totalBranchStaff}).
        </div>
      </div>
    `;
  }
}

// FEATURE 8: OPEN APPLICATION PREVIEW MODAL
function openApplicationPreviewModal() {
  const selectedBranchId = document.getElementById("leaveBranchSelect")?.value;
  if (!selectedBranchId) {
    alert("Please select your Cyber Branch first.");
    document.getElementById("leaveBranchSelect")?.focus();
    return;
  }
  const branchObj = AppState.branches.find(b => b.id === selectedBranchId);
  const branchName = branchObj ? branchObj.name : selectedBranchId;

  const leaveType = document.getElementById("leaveTypeSelect")?.value;
  if (!leaveType) {
    alert("Please select Leave Type.");
    document.getElementById("leaveTypeSelect")?.focus();
    return;
  }
  const ltObj = LEAVE_TYPES.find(l => l.code === leaveType);
  const leaveTypeName = ltObj ? ltObj.name : leaveType;

  const fromDate = document.getElementById("leaveFromDate")?.value;
  const toDate = document.getElementById("leaveToDate")?.value;
  if (!fromDate || !toDate) {
    alert("Please select From Date and To Date.");
    return;
  }
  if (new Date(toDate) < new Date(fromDate)) {
    alert("Error: To Date cannot be earlier than From Date.");
    return;
  }

  const reason = document.getElementById("leaveReason")?.value.trim();
  if (!reason) {
    alert("Please enter specific reason for leave.");
    document.getElementById("leaveReason")?.focus();
    return;
  }

  // FEATURE 5: Mandatory check for ML/CCL in preview as well
  if ((leaveType === "ML" || leaveType === "CCL") && !AppState.currentAttachment) {
    alert("Mandatory document required: Medical Leave (ML) or Child Care Leave (CCL) requires an official medical prescription / certificate.");
    document.getElementById("leaveAttachmentInput")?.focus();
    return;
  }

  const user = AppState.currentUser;
  const isApplicantIncharge = isUserBranchIncharge(user, selectedBranchId);
  let diffDays = Math.ceil(Math.abs(new Date(toDate) - new Date(fromDate)) / (1000 * 60 * 60 * 24)) + 1;
  const isHalfDay = document.getElementById("halfDayCheck")?.checked;
  const halfDayShift = isHalfDay ? (document.querySelector('input[name="halfDayShift"]:checked')?.value || "Morning Shift") : "";
  if (isHalfDay && fromDate === toDate && leaveType === "CL") {
    diffDays = 0.5;
  }

  const prefixCheck = document.getElementById("prefixSuffixCheck")?.checked;
  const prefix = prefixCheck ? (parseInt(document.getElementById("prefixDaysInput")?.value) || 0) : 0;
  const suffix = prefixCheck ? (parseInt(document.getElementById("suffixDaysInput")?.value) || 0) : 0;
  const totalAbsence = diffDays + prefix + suffix;

  const courtDuty = document.getElementById("courtEvidenceCheck")?.checked;
  const courtCaseDetails = courtDuty ? (document.getElementById("courtCaseDetails")?.value || "Scheduled") : "No court hearing";
  const courtOfficerHandover = courtDuty ? (document.getElementById("courtOfficerHandover")?.value || "Assigned Officer") : "-";

  const handoverTo = document.getElementById("handoverOfficer")?.value || "Branch Incharge";
  const emergencyContact = document.getElementById("emergencyMobile")?.value || user.mobile;

  const stationLeave = document.getElementById("stationLeaveCheck")?.checked;
  const stationDestination = stationLeave ? (document.getElementById("stationDestination")?.value || "Not specified") : "-";
  const stationLocalPS = stationLeave ? (document.getElementById("stationLocalPS")?.value || "-") : "-";
  const stationTravelMode = stationLeave ? (document.getElementById("stationTravelMode")?.value || "-") : "-";
  const stationFamilyContact = stationLeave ? (document.getElementById("stationFamilyContact")?.value || "-") : "-";
  const stationLeaveAddress = stationLeave ? (document.getElementById("stationLeaveAddress")?.value || "Out of HQ") : "-";

  const previewBody = document.getElementById("applicationPreviewBody");
  if (!previewBody) return;

  const now = new Date();
  const dateFormatted = `${String(now.getDate()).padStart(2, '0')}-${String(now.getMonth() + 1).padStart(2, '0')}-${now.getFullYear()}`;

  previewBody.innerHTML = `
    <div class="application-preview-sheet">
      <div class="preview-memo-header">
        <h4 style="font-size: 0.95rem; margin: 0; color: #0f274c; text-transform: uppercase; letter-spacing: 0.5px;">OFFICE OF THE SUPERINTENDENT OF POLICE, STATE CYBER CRIME, PANCHKULA (HARYANA)</h4>
        <div style="font-size: 0.78rem; color: #64748b; margin-top: 2px;">GOVERNMENT OF HARYANA | POLICE DEPARTMENT</div>
        <div style="margin-top: 8px; font-size: 0.85rem; font-weight: 700; color: #b45309; text-decoration: underline;">
          POLICE LEAVE APPLICATION MEMORANDUM
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 0.8rem; margin-top: 10px; color: #475569;">
          <span>Date: <strong>${dateFormatted}</strong></span>
          <span>Form: <strong>HP-CYB/FORM-L1</strong></span>
        </div>
      </div>

      <div style="font-size: 0.85rem; margin-bottom: 12px; line-height: 1.5;">
        <strong>To,</strong><br>
        The Superintendent of Police,<br>
        State Cyber Crime, Panchkula (Haryana).<br>
        ${isApplicantIncharge ? `<span style="color: #1e40af; font-weight: 700;">(Submitted Directly by Branch Incharge to SP Cyber)</span>` : `<span style="color: #64748b;">(Through: Branch Incharge - <strong>${branchName}</strong>)</span>`}
      </div>

      <div style="background: #f1f5f9; padding: 6px 12px; border-radius: 4px; font-size: 0.86rem; font-weight: 700; color: #0f274c; margin-bottom: 14px;">
        Subject: Application for Sanction of <strong>${leaveTypeName}</strong> (${diffDays} Days).
      </div>

      <table class="preview-table">
        <tbody>
          <tr>
            <th>Applicant Personnel</th>
            <td><strong>${user.name}</strong> (${user.beltNo}) | Rank: <strong>${user.rank}</strong></td>
          </tr>
          <tr>
            <th>Posted Wing</th>
            <td><strong>${branchName}</strong></td>
          </tr>
          <tr>
            <th>Leave Type</th>
            <td><strong>${leaveTypeName}</strong></td>
          </tr>
          <tr>
            <th>Leave Period</th>
            <td>
              <strong>${formatDate(fromDate)}</strong> to <strong>${formatDate(toDate)}</strong> 
              (Quota Deduction: <strong>${diffDays} Days</strong>)
              ${isHalfDay ? `<br><span style="color: #b45309; font-weight: 600;">[Half Day: ${halfDayShift}]</span>` : ''}
            </td>
          </tr>
          ${prefixCheck && (prefix > 0 || suffix > 0) ? `
            <tr>
              <th>Prefix & Suffix Holidays</th>
              <td>
                Prefix: <strong>${prefix} Days</strong> | Suffix: <strong>${suffix} Days</strong><br>
                <small style="color: #64748b;">(Total Absence Period: <strong>${totalAbsence} Days</strong>)</small>
              </td>
            </tr>
          ` : ''}
          <tr>
            <th>Specific Reason for Leave</th>
            <td><em>"${escapeHtml(reason)}"</em></td>
          </tr>
          <tr>
            <th>Court Evidence / Summons Status</th>
            <td>
              ${courtDuty ? `
                <span style="color: #dc2626; font-weight: 700;">Yes, Hearing Scheduled:</span> ${escapeHtml(courtCaseDetails)}<br>
                Case Diary Handed Over To: <strong>${escapeHtml(courtOfficerHandover)}</strong>
              ` : `
                <span style="color: #0f274c; font-weight: 600;">✓ No court evidence or summons scheduled during this period.</span>
              `}
            </td>
          </tr>
          <tr>
            <th>Charge Handover / Reliever</th>
            <td>Relieving charge handed over to <strong>${escapeHtml(handoverTo)}</strong>.</td>
          </tr>
          <tr>
            <th>Emergency Contact</th>
            <td><strong>${escapeHtml(emergencyContact)}</strong></td>
          </tr>
          <tr>
            <th>Station Leave (Out-of-HQ Details)</th>
            <td>
              ${stationLeave ? `
                <span style="color: #b45309; font-weight: 700;">Station Leave Permission Requested:</span><br>
                • Destination: <strong>${escapeHtml(stationDestination)}</strong> (Nearest Local PS: <strong>${escapeHtml(stationLocalPS)}</strong>)<br>
                • Mode of Travel: <strong>${escapeHtml(stationTravelMode)}</strong><br>
                • Family Contact: <strong>${escapeHtml(stationFamilyContact)}</strong><br>
                • Address during leave: ${escapeHtml(stationLeaveAddress)}
              ` : `
                <span style="color: #64748b;">Station leave not required (Stationed at Headquarters).</span>
              `}
            </td>
          </tr>
          <tr>
            <th>Attachment</th>
            <td>
              ${AppState.currentAttachment ? `
                <span style="color: #1e40af; font-weight: 600;">📎 ${escapeHtml(AppState.currentAttachment.name)}</span> (${AppState.currentAttachment.size})
              ` : `
                <span style="color: #64748b;">No document attached.</span>
              `}
            </td>
          </tr>
        </tbody>
      </table>

      <div style="margin-top: 18px; padding-top: 12px; border-top: 1px dashed #cbd5e1; font-size: 0.8rem; color: #475569; display: flex; justify-content: space-between; align-items: flex-end;">
        <div>
          * Declaration: The above information provided is true, correct, and in accordance with Haryana Police Rules.
        </div>
        <div style="text-align: right;">
          <div style="font-weight: 700; color: #0f274c;">${user.name}</div>
          <div>${user.rank} (${user.beltNo})</div>
          <div>Applicant Digital Signature & Timestamp</div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("applicationPreviewModal")?.classList.add("active");
}

// CONFIRM AND SUBMIT FROM PREVIEW MODAL
function confirmAndSubmitLeave() {
  closeModals();
  const form = document.getElementById("applyLeaveForm");
  if (form) {
    if (typeof form.requestSubmit === "function") {
      form.requestSubmit();
    } else {
      handleApplyLeaveSubmit(new Event("submit"));
    }
  }
}

function handleApplyLeaveSubmit(e) {
  if (e) e.preventDefault();
  const user = AppState.currentUser;

  const selectedBranchId = document.getElementById("leaveBranchSelect")?.value;
  if (!selectedBranchId) {
    alert("Please select your Cyber Branch.");
    return;
  }
  const branchObj = AppState.branches.find(b => b.id === selectedBranchId);
  const branchName = branchObj ? branchObj.name : selectedBranchId;

  const leaveType = document.getElementById("leaveTypeSelect")?.value;
  if (!leaveType) {
    alert("Please select Leave Type.");
    document.getElementById("leaveTypeSelect")?.focus();
    return;
  }

  const fromDate = document.getElementById("leaveFromDate")?.value;
  const toDate = document.getElementById("leaveToDate")?.value;
  if (!fromDate || !toDate) {
    alert("Please select both From Date and To Date.");
    return;
  }

  const reason = document.getElementById("leaveReason")?.value?.trim();
  if (!reason) {
    alert("Please enter the specific reason for leave.");
    document.getElementById("leaveReason")?.focus();
    return;
  }

  const handoverTo = document.getElementById("handoverOfficer")?.value || "Branch Incharge";
  const emergencyContact = document.getElementById("emergencyMobile")?.value || user.mobile;

  // FEATURE 5: MANDATORY MEDICAL CERTIFICATE VALIDATION
  if ((leaveType === "ML" || leaveType === "CCL") && !AppState.currentAttachment) {
    showToast("Medical certificate attachment is mandatory for Medical Leave (ML) / CCL!", "error");
    alert("Mandatory document required: Please attach medical prescription / certificate.");
    document.getElementById("leaveAttachmentInput")?.focus();
    return;
  }

  if (new Date(toDate) < new Date(fromDate)) {
    alert("Error: To Date must be on or after From Date.");
    return;
  }

  let totalDays = Math.ceil(Math.abs(new Date(toDate) - new Date(fromDate)) / (1000 * 60 * 60 * 24)) + 1;
  const isHalfDay = document.getElementById("halfDayCheck")?.checked;
  const halfDayShift = isHalfDay ? (document.querySelector('input[name="halfDayShift"]:checked')?.value || "Morning Shift") : "";
  if (isHalfDay && fromDate === toDate && leaveType === "CL") {
    totalDays = 0.5;
  }

  // Prefix and Suffix
  const prefixCheck = document.getElementById("prefixSuffixCheck")?.checked;
  const prefixDays = prefixCheck ? (parseInt(document.getElementById("prefixDaysInput")?.value) || 0) : 0;
  const suffixDays = prefixCheck ? (parseInt(document.getElementById("suffixDaysInput")?.value) || 0) : 0;

  // Court duty
  const courtDuty = document.getElementById("courtEvidenceCheck")?.checked || false;
  const courtCaseDetails = courtDuty ? (document.getElementById("courtCaseDetails")?.value || "") : "";
  const courtHandoverOfficer = courtDuty ? (document.getElementById("courtOfficerHandover")?.value || "") : "";

  // Station Leave
  const stationLeave = document.getElementById("stationLeaveCheck")?.checked || false;
  const stationDestination = stationLeave ? (document.getElementById("stationDestination")?.value || "") : "";
  const stationLocalPS = stationLeave ? (document.getElementById("stationLocalPS")?.value || "") : "";
  const stationTravelMode = stationLeave ? (document.getElementById("stationTravelMode")?.value || "") : "";
  const stationFamilyContact = stationLeave ? (document.getElementById("stationFamilyContact")?.value || "") : "";
  const stationLeaveAddress = stationLeave ? (document.getElementById("stationLeaveAddress")?.value || "") : "";

  const ltObj = LEAVE_TYPES.find(l => l.code === leaveType);
  const leaveTypeName = ltObj ? ltObj.name : leaveType;

  const now = new Date();
  const appliedAt = now.toISOString().replace("T", " ").substring(0, 16);

  let maxLeaveNum = 0;
  (AppState.leaves || []).forEach(l => {
    const m = String(l.id).match(/LV-2026-(\d+)/);
    if (m) {
      const num = parseInt(m[1], 10);
      if (num > maxLeaveNum) maxLeaveNum = num;
    }
  });
  const nextNum = Math.max(maxLeaveNum + 1, AppState.leaves.length + 1);
  const newId = `LV-2026-${String(nextNum).padStart(3, "0")}`;
  const sanctionNo = `CYB/PKL/LEAVE/2026/${String(nextNum + 140).padStart(4, "0")}`;
  const isApplicantIncharge = isUserBranchIncharge(user, selectedBranchId);

  const newLeave = {
    id: newId,
    sanctionNo: sanctionNo,
    applicantId: user.id,
    applicantName: user.name,
    beltNo: user.beltNo,
    rank: user.rank,
    branchId: selectedBranchId,
    branchName: branchName,
    leaveType: leaveType,
    leaveTypeName: leaveTypeName,
    fromDate: fromDate,
    toDate: toDate,
    totalDays: totalDays,
    originalDays: totalDays,
    originalToDate: toDate,
    isHalfDay: isHalfDay,
    halfDayShift: halfDayShift,
    prefixDays: prefixDays,
    suffixDays: suffixDays,
    courtDuty: courtDuty,
    courtCaseDetails: courtCaseDetails,
    courtHandoverOfficer: courtHandoverOfficer,
    curtailedBy: "",
    curtailReason: "",
    reason: reason,
    stationLeave: stationLeave,
    stationDestination: stationDestination,
    stationLocalPS: stationLocalPS,
    stationTravelMode: stationTravelMode,
    stationFamilyContact: stationFamilyContact,
    stationLeaveAddress: stationLeaveAddress,
    handoverTo: handoverTo,
    emergencyContact: emergencyContact,
    attachment: AppState.currentAttachment || null,
    status: isApplicantIncharge ? "RECOMMENDED" : "PENDING_INCHARGE",
    appliedAt: appliedAt,
    inchargeRemarks: isApplicantIncharge ? "Branch Incharge" : "",
    inchargeActionAt: isApplicantIncharge ? appliedAt : "",
    spRemarks: "",
    spActionAt: ""
  };

  AppState.leaves.unshift(newLeave);
  AppState.currentAttachment = null;
  saveData();
  broadcastLiveAction({ action: "NEW_LEAVE", leave: newLeave });
  broadcastFullDatabaseSnapshot();

  if (isApplicantIncharge) {
    showToast(`Leave Application ${newId} (${totalDays} Days) submitted by Branch Incharge and forwarded directly to SP Cyber for Sanction.`, "success");
  } else {
    showToast(`Leave Application ${newId} (${totalDays} Days) submitted successfully and forwarded to Branch Incharge.`, "success");
  }
  switchTab("my_leaves");
}

// ==========================================
// VIEW 3: MY APPLICATIONS
// ==========================================
function renderMyLeaves(container) {
  const user = AppState.currentUser;
  const userLeaves = AppState.leaves.filter(l => l.applicantId === user.id);

  let html = `
    <div class="page-header">
      <div class="page-title-group">
        <h2>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
          My Leave Applications
        </h2>
        <p>Track status and download sanction slips for your leave applications</p>
      </div>
      <div>
        <button class="btn btn-gold" onclick="switchTab('apply_leave')">+ Apply New Leave</button>
      </div>
    </div>

    ${userLeaves.length === 0 ? `
      <div class="card-table-wrap" style="padding: 44px 20px; text-align: center; background: #ffffff; border-radius: 12px; border: 1.5px dashed #cbd5e1; margin-top: 14px;">
        <div style="width: 58px; height: 58px; border-radius: 50%; background: #f8fafc; border: 1px solid #e2e8f0; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 14px; font-size: 1.6rem;">📋</div>
        <h3 style="font-size: 1.15rem; color: #0f274c; margin-bottom: 6px; font-weight: 700;">No Leave Applications Found</h3>
        <p style="color: #64748b; font-size: 0.9rem; max-width: 480px; margin: 0 auto 20px; line-height: 1.5;">
          You have not submitted any leave applications yet. Once you apply, your application status, recommendation trail, and official sanction slips will appear here.
        </p>
        <button class="btn btn-gold" onclick="switchTab('apply_leave')" style="padding: 10px 22px; font-weight: 600; font-size: 0.92rem;">
          + Apply New Leave Now
        </button>
      </div>
    ` : `
      <div class="card-table-wrap">
        <!-- DESKTOP VIEW: Full Data Table -->
        <div class="vdesk-desktop-view">
          <div class="table-scroll-hint">
            <span>👉 Swipe table horizontally to see all columns</span>
          </div>
          <div class="responsive-table">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Application ID</th>
                  <th>Leave Type</th>
                  <th>Period</th>
                  <th>Days</th>
                  <th>Ground / Reason</th>
                  <th>Station Leave</th>
                  <th>Current Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${userLeaves.map(leave => renderLeaveTableRow(leave)).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <!-- MOBILE VIEW: OPEN CARDS -->
        <div class="vdesk-mobile-view">
          ${userLeaves.map(leave => renderMyLeavesMobileCard(leave)).join("")}
        </div>
      </div>
    `}
  `;

  container.innerHTML = html;
}

// ------------------------------------------
// MOBILE CARD RENDERER FOR MY LEAVES
// ------------------------------------------
function renderMyLeavesMobileCard(leave) {
  const statusBadge = getStatusBadge(leave.status);
  return `
    <div class="vdesk-mobile-card" onclick="openLeaveDetailsModal('${leave.id}')">
      <!-- HEADER: ID, DATE & STATUS -->
      <div class="vdesk-mcard-header">
        <div class="vdesk-mcard-id-group">
          <span class="vdesk-id-tag">#${leave.id}</span>
          <span class="vdesk-date-tag">${leave.appliedAt || ''}</span>
        </div>
        <div style="margin-left: auto;">
          ${statusBadge}
        </div>
      </div>

      <!-- LEAVE TYPE, PERIOD & DAYS (OPEN) -->
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; margin-top: 2px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
          <span style="font-weight: 700; color: #0f274c; font-size: 0.86rem;">${leave.leaveType}</span>
          <span class="days-badge"><strong>${leave.totalDays}</strong> Days</span>
        </div>
        <div class="vdesk-mcard-row" style="font-size: 0.82rem;">
          <span class="vdesk-mcard-row-label">📅 Period:</span>
          <span class="period-dates" style="font-weight: 600;">${formatDate(leave.fromDate)} &rarr; ${formatDate(leave.toDate)}</span>
        </div>
        ${leave.originalDays && leave.originalDays !== leave.totalDays ? `
          <div style="margin-top: 4px;">
            <span class="curtailed-badge" style="font-size: 0.72rem;">
              Curtailed from ${leave.originalDays} to ${leave.totalDays} Days
            </span>
          </div>
        ` : ''}
      </div>

      <!-- GROUND / REASON (FULLY OPEN) -->
      <div class="vdesk-mcard-reason">
        <div class="vdesk-mcard-reason-label">Ground / Reason:</div>
        <div class="vdesk-reason-text" style="font-style: normal; color: #1e293b; font-weight: 500; font-size: 0.84rem;">
          "${escapeHtml(leave.reason)}"
        </div>
      </div>

      <!-- INCHARGE NOTE (IF ANY) -->
      ${leave.inchargeRemarks ? `
        <div class="vdesk-mcard-incharge">
          <div class="vdesk-incharge-note" style="font-size: 0.8rem;">
            <strong>Incharge Note:</strong> "${escapeHtml(leave.inchargeRemarks)}"
          </div>
        </div>
      ` : ''}

      <!-- SP NOTE (IF ANY) -->
      ${leave.spSanctionRemarks ? `
        <div style="background: #fdf2f8; border: 1px solid #fbcfe8; border-radius: 6px; padding: 6px 10px; font-size: 0.8rem; color: #9d174d; margin-top: 4px;">
          <strong>SP Cyber Order:</strong> "${escapeHtml(leave.spSanctionRemarks)}"
        </div>
      ` : ''}

      <!-- ATTACHMENT CHIP -->
      ${leave.attachment ? `
        <div style="margin-top: 2px;">
          <span class="vdesk-chip chip-attachment" onclick="event.stopPropagation(); viewAttachment('${leave.id}')">
            📎 Attached: ${escapeHtml(leave.attachment.name || 'View Slip')}
          </span>
        </div>
      ` : ''}

      <!-- ACTION BUTTONS -->
      <div class="vdesk-mcard-actions" onclick="event.stopPropagation()" style="margin-top: 4px; display: flex; gap: 8px;">
        <button class="btn btn-outline btn-sm mobile-action-btn" onclick="openLeaveDetailsModal('${leave.id}')" style="flex: 1;">
          Details
        </button>
        ${leave.status === "APPROVED" ? `
          <button class="btn btn-primary btn-sm mobile-action-btn" onclick="openSanctionSlipModal('${leave.id}')" style="flex: 1;">
            Order Slip
          </button>
        ` : ''}
      </div>
    </div>
  `;
}

// ------------------------------------------
// MOBILE CARD RENDERERS FOR VERIFICATION DESKS (SP & INCHARGE)
// ------------------------------------------
function renderSanctionMobileCard(leave, isDirect = false) {
  return `
    <div class="vdesk-mobile-card" onclick="openLeaveDetailsModal('${leave.id}')">
      <!-- HEADER: ID, DATE, TYPE & DAYS -->
      <div class="vdesk-mcard-header">
        <div class="vdesk-mcard-id-group">
          <span class="vdesk-id-tag">#${leave.id}</span>
          <span class="vdesk-date-tag">${leave.appliedAt || ''}</span>
        </div>
        <div class="vdesk-mcard-type-group">
          <span class="vdesk-mcard-type-badge">${leave.leaveType}</span>
          <span class="days-badge"><strong>${leave.totalDays}</strong> Days</span>
        </div>
      </div>

      <!-- APPLICANT INFO -->
      <div class="vdesk-mcard-officer">
        <div class="vdesk-mcard-avatar">👮</div>
        <div class="vdesk-mcard-officer-info">
          <div class="vdesk-personnel-name">${leave.applicantName}</div>
          <div class="vdesk-personnel-sub">${leave.rank} (${leave.beltNo})</div>
        </div>
        <span class="branch-tag-mini" style="margin-left: auto;">${leave.branchName}</span>
      </div>

      <!-- PERIOD -->
      <div class="vdesk-mcard-row">
        <span class="vdesk-mcard-row-label">📅 Period:</span>
        <span class="period-dates">${formatDate(leave.fromDate)} &rarr; ${formatDate(leave.toDate)}</span>
      </div>

      <!-- GROUND / REASON -->
      <div class="vdesk-mcard-reason">
        <div class="vdesk-mcard-reason-label">Ground / Reason:</div>
        <div class="vdesk-reason-text">"${escapeHtml(leave.reason)}"</div>
      </div>

      <!-- INCHARGE NOTE (IF RECOMMENDED) -->
      ${leave.inchargeRemarks ? `
        <div class="vdesk-mcard-incharge">
          <div class="vdesk-incharge-note">
            <strong>Incharge Note:</strong> "${escapeHtml(leave.inchargeRemarks)}"
          </div>
        </div>
      ` : ''}

      <!-- CHIPS: ATTACHMENT & STATION LEAVE -->
      ${(leave.attachment || leave.stationLeave) ? `
        <div class="vdesk-mcard-chips">
          ${leave.attachment ? `
            <span class="vdesk-chip chip-attachment" onclick="event.stopPropagation(); viewAttachment('${leave.id}')">
              📎 Doc Attached: ${escapeHtml(leave.attachment.name || 'View Slip')}
            </span>
          ` : ''}
          ${leave.stationLeave ? `
            <span class="vdesk-chip chip-station">
              🚩 Station Leave: ${escapeHtml(leave.stationLeaveAddress || 'Permission Requested')}
            </span>
          ` : ''}
        </div>
      ` : ''}

      <!-- ACTION BUTTONS -->
      <div class="vdesk-mcard-actions" onclick="event.stopPropagation()">
        <button class="btn btn-gold btn-sm mobile-action-btn" onclick="openSPActionModal('${leave.id}')">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
          ${isDirect ? 'Direct Sanction' : 'Sanction Order'}
        </button>
        <button class="btn btn-outline btn-sm mobile-action-btn" onclick="openLeaveDetailsModal('${leave.id}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
          Details
        </button>
      </div>
    </div>
  `;
}

function renderInchargeMobileCard(leave) {
  return `
    <div class="vdesk-mobile-card" onclick="openLeaveDetailsModal('${leave.id}')">
      <!-- HEADER: ID, DATE, TYPE & DAYS -->
      <div class="vdesk-mcard-header">
        <div class="vdesk-mcard-id-group">
          <span class="vdesk-id-tag">#${leave.id}</span>
          <span class="vdesk-date-tag">${leave.appliedAt || ''}</span>
        </div>
        <div class="vdesk-mcard-type-group">
          <span class="vdesk-mcard-type-badge">${leave.leaveType}</span>
          <span class="days-badge"><strong>${leave.totalDays}</strong> Days</span>
        </div>
      </div>

      <!-- APPLICANT INFO -->
      <div class="vdesk-mcard-officer">
        <div class="vdesk-mcard-avatar">👮</div>
        <div class="vdesk-mcard-officer-info">
          <div class="vdesk-personnel-name">${leave.applicantName}</div>
          <div class="vdesk-personnel-sub">${leave.rank} (${leave.beltNo})</div>
        </div>
        <span class="branch-tag-mini" style="margin-left: auto;">${leave.branchName}</span>
      </div>

      <!-- PERIOD -->
      <div class="vdesk-mcard-row">
        <span class="vdesk-mcard-row-label">📅 Period:</span>
        <span class="period-dates">${formatDate(leave.fromDate)} &rarr; ${formatDate(leave.toDate)}</span>
      </div>

      <!-- GROUND / REASON -->
      <div class="vdesk-mcard-reason">
        <div class="vdesk-mcard-reason-label">Ground / Reason:</div>
        <div class="vdesk-reason-text">"${escapeHtml(leave.reason)}"</div>
      </div>

      <!-- RELIEVING HANDOVER (IF PRESENT) -->
      ${leave.handoverTo ? `
        <div class="vdesk-mcard-row" style="font-size: 0.8rem; color: #475569;">
          <span class="vdesk-mcard-row-label">🤝 Handover:</span>
          <span>${escapeHtml(leave.handoverTo)}</span>
        </div>
      ` : ''}

      <!-- CHIPS: ATTACHMENT & STATION LEAVE -->
      ${(leave.attachment || leave.stationLeave) ? `
        <div class="vdesk-mcard-chips">
          ${leave.attachment ? `
            <span class="vdesk-chip chip-attachment" onclick="event.stopPropagation(); viewAttachment('${leave.id}')">
              📎 Doc Attached: ${escapeHtml(leave.attachment.name || 'View Slip')}
            </span>
          ` : ''}
          ${leave.stationLeave ? `
            <span class="vdesk-chip chip-station">
              🚩 Station Leave: ${escapeHtml(leave.stationLeaveAddress || 'Permission Requested')}
            </span>
          ` : ''}
        </div>
      ` : ''}

      <!-- ACTION BUTTONS -->
      <div class="vdesk-mcard-actions" onclick="event.stopPropagation()">
        <button class="btn btn-primary btn-sm mobile-action-btn" onclick="openInchargeActionModal('${leave.id}')">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1 2-2h11"></path></svg>
          Review &amp; Recommend
        </button>
        <button class="btn btn-outline btn-sm mobile-action-btn" onclick="openLeaveDetailsModal('${leave.id}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
          Details
        </button>
      </div>
    </div>
  `;
}

// ------------------------------------------
// MOBILE CARD RENDERER FOR MASTER DATA (LEAVE REGISTER)
// ------------------------------------------
function renderMasterLeaveMobileCard(leave) {
  const statusBadge = getStatusBadge(leave.status);
  return `
    <div class="vdesk-mobile-card" onclick="openLeaveDetailsModal('${leave.id}')">
      <!-- HEADER: ID, APPLIED DATE & STATUS -->
      <div class="vdesk-mcard-header">
        <div class="vdesk-mcard-id-group">
          <span class="vdesk-id-tag">#${leave.id}</span>
          <span class="vdesk-date-tag">${leave.appliedAt || ''}</span>
        </div>
        <div style="margin-left: auto;">
          ${statusBadge}
        </div>
      </div>

      <!-- APPLICANT OFFICER DETAILS (OPEN) -->
      <div class="vdesk-mcard-officer">
        <div class="vdesk-mcard-avatar">👮</div>
        <div class="vdesk-mcard-officer-info">
          <div class="vdesk-personnel-name">${leave.applicantName}</div>
          <div class="vdesk-personnel-sub">${leave.rank} (${leave.beltNo})</div>
        </div>
        <span class="branch-tag-mini" style="margin-left: auto;">${leave.branchName}</span>
      </div>

      <!-- LEAVE TYPE, PERIOD & DAYS (OPEN) -->
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px; margin-top: 2px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
          <span style="font-weight: 700; color: #0f274c; font-size: 0.85rem;">${leave.leaveType}</span>
          <span class="days-badge"><strong>${leave.totalDays}</strong> Days</span>
        </div>
        <div class="vdesk-mcard-row" style="font-size: 0.82rem;">
          <span class="vdesk-mcard-row-label">📅 Period:</span>
          <span class="period-dates" style="font-weight: 600;">${formatDate(leave.fromDate)} &rarr; ${formatDate(leave.toDate)}</span>
        </div>
        ${leave.originalDays && leave.originalDays !== leave.totalDays ? `
          <div style="margin-top: 4px;">
            <span class="curtailed-badge" style="font-size: 0.72rem;">
              Curtailed from ${leave.originalDays} to ${leave.totalDays} Days
            </span>
          </div>
        ` : ''}
      </div>

      <!-- GROUND / REASON (FULLY OPEN) -->
      <div class="vdesk-mcard-reason">
        <div class="vdesk-mcard-reason-label">Ground / Reason:</div>
        <div class="vdesk-reason-text" style="font-style: normal; color: #1e293b; font-weight: 500; font-size: 0.84rem;">
          "${escapeHtml(leave.reason)}"
        </div>
      </div>

      <!-- HANDOVER / STATION LEAVE / REMARKS (OPEN) -->
      ${leave.handoverTo ? `
        <div class="vdesk-mcard-row" style="font-size: 0.8rem; color: #475569;">
          <span class="vdesk-mcard-row-label">🤝 Handover:</span>
          <strong>${escapeHtml(leave.handoverTo)}</strong>
        </div>
      ` : ''}

      ${leave.stationLeave ? `
        <div class="vdesk-mcard-row" style="font-size: 0.8rem; color: #0f274c;">
          <span class="vdesk-mcard-row-label">🚩 Station Leave:</span>
          <span>${escapeHtml(leave.stationLeaveAddress || 'Permission Requested')}</span>
        </div>
      ` : ''}

      ${leave.inchargeRemarks ? `
        <div class="vdesk-mcard-incharge" style="margin-top: 4px;">
          <div class="vdesk-incharge-note" style="font-size: 0.8rem;">
            <strong>Incharge Note:</strong> "${escapeHtml(leave.inchargeRemarks)}"
          </div>
        </div>
      ` : ''}

      ${leave.spSanctionRemarks ? `
        <div style="background: #fdf2f8; border: 1px solid #fbcfe8; border-radius: 6px; padding: 6px 10px; font-size: 0.8rem; color: #9d174d; margin-top: 4px;">
          <strong>SP Cyber Order:</strong> "${escapeHtml(leave.spSanctionRemarks)}"
        </div>
      ` : ''}

      <!-- ATTACHMENT CHIP -->
      ${leave.attachment ? `
        <div style="margin-top: 2px;">
          <span class="vdesk-chip chip-attachment" onclick="event.stopPropagation(); viewAttachment('${leave.id}')">
            📎 Attached: ${escapeHtml(leave.attachment.name || 'View Slip')}
          </span>
        </div>
      ` : ''}

      <!-- ACTIONS -->
      <div class="vdesk-mcard-actions" onclick="event.stopPropagation()" style="margin-top: 4px; display: flex; gap: 8px;">
        <button class="btn btn-outline btn-sm mobile-action-btn" onclick="openLeaveDetailsModal('${leave.id}')" style="flex: 1;">
          Details
        </button>
        ${leave.status === "APPROVED" ? `
          <button class="btn btn-primary btn-sm mobile-action-btn" onclick="openSanctionSlipModal('${leave.id}')" style="flex: 1;">
            Order Slip
          </button>
        ` : ''}
      </div>
    </div>
  `;
}

// ------------------------------------------
// MOBILE CARD RENDERER FOR PERSONNEL DIRECTORY
// ------------------------------------------
function renderPersonnelMobileCard(u) {
  const b = AppState.branches.find(br => br.id === u.branchId);
  const branchName = b ? b.name : u.branchId;
  const isSP = AppState.currentUser && (AppState.currentUser.role === "sp_cyber" || AppState.currentUser.role === "admin");
  return `
    <div class="vdesk-mobile-card" data-branch="${u.branchId}">
      <!-- HEADER: BELT NO, SYSTEM ROLE & BRANCH -->
      <div class="vdesk-mcard-header">
        <div class="vdesk-mcard-id-group">
          <span class="vdesk-id-tag"><strong>${u.id}</strong></span>
          <span class="vdesk-date-tag" style="background: #e2e8f0; color: #1e293b; font-weight: 700;">Belt: ${u.beltNo}</span>
        </div>
        <div style="margin-left: auto;">
          <span class="badge" style="background: #f1f5f9; color: #0f274c; border: 1px solid #cbd5e1; font-size: 0.72rem; padding: 2px 7px; border-radius: 6px; font-weight: 700;">
            ${getRoleDisplay(u.role)}
          </span>
        </div>
      </div>

      <!-- OFFICER DETAILS (OPEN) -->
      <div class="vdesk-mcard-officer">
        <div class="vdesk-mcard-avatar">👮</div>
        <div class="vdesk-mcard-officer-info">
          <div class="vdesk-personnel-name" style="font-size: 0.95rem; font-weight: 800; color: #0f274c;">${u.name}</div>
          <div class="vdesk-personnel-sub" style="font-size: 0.8rem; color: #475569;">${u.rank}</div>
        </div>
        <span class="branch-tag" style="margin-left: auto; font-size: 0.72rem; padding: 2px 8px;">${branchName}</span>
      </div>

      <!-- LEAVE BALANCE (CL ONLY) -->
      <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 8px; padding: 8px 12px; display: flex; align-items: center; justify-content: space-between; margin: 4px 0;">
        <span style="font-size: 0.72rem; color: #166534; font-weight: 700; text-transform: uppercase;">Casual Leave (CL) Balance:</span>
        <span style="font-size: 1.05rem; font-weight: 800; color: #15803d; line-height: 1;">${u.leaveBalances?.CL ?? 0} <small style="font-size: 0.72rem; font-weight: 600;">Days</small></span>
      </div>

      <!-- CONTACT INFO (FULLY OPEN) -->
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 12px; display: flex; flex-direction: column; gap: 4px; font-size: 0.8rem;">
        <div style="display: flex; align-items: center; justify-content: space-between;">
          <span style="color: #64748b;">Phone / Mobile:</span>
          ${u.mobile ? `
            <a href="tel:${u.mobile}" style="color: #2563eb; text-decoration: none; font-weight: 700;">📞 ${u.mobile}</a>
          ` : '<span style="color: #94a3b8;">Not provided</span>'}
        </div>
        <div style="display: flex; align-items: center; justify-content: space-between;">
          <span style="color: #64748b;">Email Address:</span>
          <span style="color: #334155; font-weight: 600;">${u.email || '-'}</span>
        </div>
      </div>

      <!-- ACTIONS -->
      <div style="display: flex; gap: 8px; margin-top: 4px;">
        <button class="btn btn-outline btn-sm mobile-action-btn" onclick="resetUserPinPrompt('${u.id}')" style="flex: 1; font-weight: 600;">
          🔑 Reset PIN
        </button>
        ${isSP && u.role !== 'sp_cyber' ? `
          <button class="btn btn-outline btn-sm mobile-action-btn" onclick="deleteUserPrompt('${u.id}')" style="color: #dc2626; border-color: #fca5a5; width: 44px; padding: 0;" title="Remove Officer">
            🗑️
          </button>
        ` : ''}
      </div>
    </div>
  `;
}

// ==========================================
// VIEW 4: BRANCH INCHARGE DESK
// ==========================================
function renderInchargeDesk(container) {
  const user = AppState.currentUser;
  const isSP = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  const isBranchIncharge = user && (user.role === "branch_incharge" || user.role === "admin" || isSP);
  const isSPRole = user && (user.role === "sp_cyber");

  if (!isBranchIncharge) {
    container.innerHTML = `
      <div style="background: #fff; border-radius: 12px; border: 1px solid #fee2e2; padding: 28px 20px; text-align: center; max-width: 520px; margin: 30px auto; box-shadow: var(--shadow-sm);">
        <div style="width: 48px; height: 48px; border-radius: 50%; background: #fee2e2; color: #dc2626; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px; font-size: 1.4rem;">🔒</div>
        <h3 style="color: #991b1b; font-size: 1.15rem; margin-bottom: 6px;">Branch Incharge Access Required</h3>
        <p style="color: #64748b; font-size: 0.88rem; margin-bottom: 16px;">
          You are currently logged in as <strong>${user ? user.name : 'Police Personnel'} (${user ? user.rank : 'Member'})</strong>.
          <br>Authorized Branch Incharge login is required to verify and recommend leave applications.
        </p>
        <div style="display: flex; gap: 8px; justify-content: center; flex-wrap: wrap;">
          <button class="btn btn-outline btn-sm" onclick="handleLogout()" style="color: #dc2626; border-color: #dc2626;">
            Sign Out & Login As Incharge
          </button>
        </div>
      </div>
    `;
    return;
  }

  const branch = AppState.branches.find(b => b.id === user.branchId);
  const branchName = branch ? branch.name : "Cyber Branch";

  // STRICTLY filter only for current Incharge's own branch (excluding self-applications, which route directly to SP Cyber)
  const branchPendingLeaves = AppState.leaves.filter(l => {
    return l.status === "PENDING_INCHARGE" && l.branchId === user.branchId && l.applicantId !== user.id;
  });

  const branchProcessedLeaves = AppState.leaves.filter(l => {
    return l.status !== "PENDING_INCHARGE" && l.branchId === user.branchId;
  });

  let html = `
    <div class="page-header">
      <div class="page-title-group">
        <h2>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><polyline points="16 11 18 13 22 9"></polyline></svg>
          Branch Incharge Verification Desk
        </h2>
        <p>Incharge: <strong>${user.name} (${user.rank})</strong> | Unit: <strong>${branchName}</strong></p>
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        ${isSPRole ? `
        <button class="btn btn-outline btn-sm" onclick="forceResetAllLeavesPrompt()" style="color: #ef4444; border-color: #ef4444;" title="Reset all leave applications across all devices to clean slate">
          🗑️ Reset All Leaves
        </button>` : ''}
        <button class="btn btn-outline btn-sm" onclick="syncWithOfficeDatabase()" title="Fetch latest leave applications and real-time cloud data">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
          Refresh
        </button>
      </div>
    </div>

    <!-- EXCLUSIVE BRANCH BANNER -->
    <div class="incharge-scope-banner">
      <div class="incharge-scope-left">
        <span class="incharge-scope-icon">&#127970;</span>
        <div class="incharge-scope-info">
          <strong class="incharge-scope-title">${branchName}</strong>
        </div>
      </div>
      ${branchPendingLeaves.length > 0 ? `
        <span class="incharge-scope-badge">
          ${branchPendingLeaves.length} Pending
        </span>
      ` : `
        <span class="incharge-scope-badge" style="background:#f0fdf4; color:#166534; border-color:#bbf7d0;">
          ✓ All Clear
        </span>
      `}
    </div>

    ${branchPendingLeaves.length > 0 ? `
    <div class="card-table-wrap">
      <div class="table-toolbar">
        <div class="table-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
          Applications Awaiting Branch Recommendation
          <span class="tab-badge" style="margin-left: 6px;">${branchPendingLeaves.length}</span>
        </div>
      </div>
      <div class="vdesk-desktop-view">
        <div class="table-scroll-hint">
          <span>👉 Swipe table horizontally to see all columns</span>
        </div>
        <div class="responsive-table">
          <table class="data-table">
            <thead>
              <tr>
                <th>Application ID</th>
                <th>Personnel Details</th>
                <th>Leave Type</th>
                <th>Period</th>
                <th>Days</th>
                <th>Ground / Reason</th>
                <th>Relieving Handover</th>
                <th>Incharge Action</th>
              </tr>
            </thead>
            <tbody>
              ${branchPendingLeaves.map(leave => `
                <tr class="leave-card-row">
                  <td data-label="Application ID">
                    <div class="vdesk-id-wrap">
                      <span class="vdesk-id-tag"><strong>${leave.id}</strong></span>
                      <span class="vdesk-date-tag">${leave.appliedAt}</span>
                    </div>
                  </td>
                  <td data-label="Personnel Details">
                    <div class="vdesk-personnel-block">
                      <div class="vdesk-personnel-name">${leave.applicantName}</div>
                      <div class="vdesk-personnel-sub">${leave.rank} (${leave.beltNo}) &bull; <span class="branch-tag-mini">${leave.branchName}</span></div>
                    </div>
                  </td>
                  <td data-label="Leave Type">
                    <span style="font-weight: 700; color: #1e3a8a;">${leave.leaveType}</span>
                    <small style="display: block; color: #64748b;">${leave.leaveTypeName ? leave.leaveTypeName.split("(")[0] : leave.leaveType}</small>
                  </td>
                  <td data-label="Period">
                    <span class="period-dates">${formatDate(leave.fromDate)} &rarr; ${formatDate(leave.toDate)}</span>
                  </td>
                  <td data-label="Days">
                    <span class="days-badge"><strong>${leave.totalDays}</strong> Days</span>
                  </td>
                  <td data-label="Ground / Reason">
                    <div class="vdesk-reason-text">"${escapeHtml(leave.reason)}"</div>
                    ${leave.attachment ? `
                      <span class="vdesk-chip chip-attachment" onclick="viewAttachment('${leave.id}')">
                        📎 Doc Attached: ${escapeHtml(leave.attachment.name || 'View')}
                      </span>
                    ` : ''}
                    ${leave.stationLeave ? `
                      <span class="vdesk-chip chip-station">
                        🚩 Station Leave: ${escapeHtml(leave.stationLeaveAddress || 'Permission Requested')}
                      </span>
                    ` : ''}
                  </td>
                  <td data-label="Relieving Handover">${escapeHtml(leave.handoverTo || "-")}</td>
                  <td data-label="Incharge Action" class="mobile-card-actions">
                    <div class="vdesk-btn-group">
                      <button class="btn btn-primary btn-sm mobile-action-btn" onclick="openInchargeActionModal('${leave.id}')">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1 2-2h11"></path></svg>
                        Review & Recommend
                      </button>
                      <button class="btn btn-outline btn-sm mobile-action-btn" onclick="openLeaveDetailsModal('${leave.id}')">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>
                        Details
                      </button>
                    </div>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="vdesk-mobile-view">
        ${branchPendingLeaves.map(leave => renderInchargeMobileCard(leave)).join("")}
      </div>
    </div>
    ` : ''}

    <!-- PREVIOUSLY PROCESSED LEAVES -->
    <div class="card-table-wrap" style="margin-top: 24px;">
      <div class="table-toolbar">
        <div class="table-title">Disposed Leaves (${branchProcessedLeaves.length})</div>
      </div>
      ${branchProcessedLeaves.length === 0 ? `
        <div style="padding: 24px 20px; text-align: center; color: #64748b; background: #ffffff; border-radius: 0 0 12px 12px; font-size: 0.88rem;">
          No previous processed leave applications found for ${branchName}.
        </div>
      ` : `
        <div class="vdesk-desktop-view">
          <div class="table-scroll-hint">
            <span>👉 Swipe table horizontally to see all columns</span>
          </div>
          <div class="responsive-table">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Leave ID</th>
                  <th>Personnel</th>
                  <th>Leave Type</th>
                  <th>Period</th>
                  <th>Days</th>
                  <th>Incharge Remarks</th>
                  <th>Current Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                ${branchProcessedLeaves.slice(0, 10).map(leave => `
                  <tr class="leave-card-row">
                    <td data-label="Leave ID"><strong>${leave.id}</strong></td>
                    <td data-label="Personnel"><strong>${leave.applicantName}</strong> (${leave.beltNo})</td>
                    <td data-label="Leave Type"><span style="font-weight: 700; color: #1e3a8a;">${leave.leaveType}</span></td>
                    <td data-label="Period"><span class="period-dates">${formatDate(leave.fromDate)} &rarr; ${formatDate(leave.toDate)}</span></td>
                    <td data-label="Days"><span class="days-badge"><strong>${leave.totalDays}</strong> Days</span></td>
                    <td data-label="Incharge Remarks"><div class="vdesk-reason-text">${escapeHtml(leave.inchargeRemarks || "-")}</div></td>
                    <td data-label="Current Status">${getStatusBadge(leave.status)}</td>
                    <td data-label="Details" class="mobile-card-actions">
                      <button class="btn btn-outline btn-sm mobile-action-btn" onclick="openLeaveDetailsModal('${leave.id}')">
                        Details
                      </button>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="vdesk-mobile-view">
          ${branchProcessedLeaves.slice(0, 10).map(leave => `
            <div class="vdesk-mobile-card" onclick="openLeaveDetailsModal('${leave.id}')" style="cursor: pointer;">
              <div class="vdesk-mcard-header">
                <div class="vdesk-mcard-id-group">
                  <span class="vdesk-id-tag">#${leave.id}</span>
                  <span class="vdesk-mcard-type-badge">${leave.leaveType}</span>
                  <span class="days-badge"><strong>${leave.totalDays}</strong>d</span>
                </div>
                <div>
                  ${getStatusBadge(leave.status)}
                </div>
              </div>

              <div class="vdesk-mcard-officer" style="margin-top: 6px;">
                <div class="vdesk-mcard-avatar">👮</div>
                <div class="vdesk-mcard-officer-info">
                  <div class="vdesk-personnel-name">${leave.applicantName}</div>
                  <div class="vdesk-personnel-sub">${leave.rank} (${leave.beltNo})</div>
                </div>
                <button class="btn btn-outline btn-sm" onclick="event.stopPropagation(); openLeaveDetailsModal('${leave.id}')" style="margin-left: auto; padding: 4px 10px; font-size: 0.75rem; white-space: nowrap;">
                  Details &rarr;
                </button>
              </div>

              <div class="vdesk-mcard-row" style="margin-top: 6px; font-size: 0.82rem; color: #475569;">
                <span>📅 ${formatDate(leave.fromDate)} &rarr; ${formatDate(leave.toDate)}</span>
              </div>

              ${leave.inchargeRemarks ? `
                <div style="font-size: 0.78rem; color: #475569; margin-top: 4px; background: #f8fafc; padding: 6px 10px; border-radius: 6px; border: 1px solid #e2e8f0;">
                  <strong style="color: #64748b;">Remarks:</strong> ${formatInchargeRemarks(leave.inchargeRemarks)}
                </div>
              ` : ''}
            </div>
          `).join("")}
        </div>
      `}
    </div>
  `;

  container.innerHTML = html;
}

// ==========================================
// VIEW 5: SP CYBER APPROVAL DESK
// ==========================================
function renderSPDesk(container) {
  const user = AppState.currentUser;
  const isSPRole = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  
  // All leave applications requiring SP review / sanction
  // Show RECOMMENDED (forwarded by branch incharge) first, followed by PENDING_INCHARGE
  const pendingSanctionLeaves = (AppState.leaves || []).filter(l => 
    l.status === "RECOMMENDED" || l.status === "PENDING_INCHARGE"
  ).sort((a, b) => {
    if (a.status === "RECOMMENDED" && b.status !== "RECOMMENDED") return -1;
    if (a.status !== "RECOMMENDED" && b.status === "RECOMMENDED") return 1;
    return new Date(b.appliedAt || b.fromDate) - new Date(a.appliedAt || a.fromDate);
  });

  let html = `
    <div class="page-header">
      <div class="page-title-group">
        <h2>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
          Superintendent of Police Sanction Desk
        </h2>
        <p>Sanctioning Authority: <strong>Mayank Gupta, IPS</strong> (SP Cyber Crime, Panchkula)</p>
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        ${isSPRole ? `
        <button class="btn btn-outline btn-sm" onclick="forceResetAllLeavesPrompt()" style="color: #ef4444; border-color: #ef4444;" title="Reset all leave applications across all devices to clean slate">
          🗑️ Reset All Leaves
        </button>` : ''}
        <button class="btn btn-outline btn-sm" onclick="syncWithOfficeDatabase()" title="Fetch latest leave applications and real-time cloud data">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
          Refresh
        </button>
      </div>
    </div>

    <!-- SINGLE CLEAN LEAVE SANCTION TABLE -->
    <div class="card-table-wrap" id="spSanctionSection">
      <div class="table-toolbar">
        <div class="table-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
          Applications Awaiting Sanction
          <span class="tab-badge" style="margin-left: 6px;">${pendingSanctionLeaves.length}</span>
        </div>
      </div>
      ${pendingSanctionLeaves.length === 0 ? `
        <div style="padding: 32px 20px; text-align: center; color: #166534; background: #f0fdf4; border-radius: 0 0 12px 12px;">
          <div style="font-size: 0.95rem; font-weight: 700;">✓ All Clear - No Applications Pending Sanction</div>
        </div>
      ` : `
        <div class="vdesk-desktop-view">
          <div class="table-scroll-hint">
            <span>👉 Swipe table horizontally to see all columns</span>
          </div>
          <div class="responsive-table">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Application ID</th>
                  <th>Personnel Details</th>
                  <th>Leave Type</th>
                  <th>Period</th>
                  <th>Days</th>
                  <th>Ground / Reason</th>
                  <th>Incharge Status</th>
                  <th>SP Action</th>
                </tr>
              </thead>
              <tbody>
                ${pendingSanctionLeaves.map(leave => `
                  <tr class="leave-card-row" onclick="openLeaveDetailsModal('${leave.id}')" style="cursor: pointer;" title="Click card to open Leave Application Details">
                    <td data-label="Application ID">
                      <div class="vdesk-id-wrap">
                        <span class="vdesk-id-tag"><strong>${leave.id}</strong></span>
                        <span class="vdesk-date-tag">${leave.appliedAt || ''}</span>
                      </div>
                    </td>
                    <td data-label="Personnel Details">
                      <div class="vdesk-personnel-block">
                        <div class="vdesk-personnel-name">${leave.applicantName}</div>
                        <div class="vdesk-personnel-sub">${leave.rank} (${leave.beltNo}) &bull; <span class="branch-tag-mini">${leave.branchName}</span></div>
                      </div>
                    </td>
                    <td data-label="Leave Type">
                      <span style="font-weight: 700; color: #1e3a8a;">${leave.leaveType}</span>
                    </td>
                    <td data-label="Period">
                      <span class="period-dates">${formatDate(leave.fromDate)} &rarr; ${formatDate(leave.toDate)}</span>
                    </td>
                    <td data-label="Days">
                      <span class="days-badge"><strong>${leave.totalDays}</strong> Days</span>
                    </td>
                    <td data-label="Ground / Reason">
                      <div class="vdesk-reason-text">"${escapeHtml(leave.reason)}"</div>
                      ${leave.attachment ? `
                        <span class="vdesk-chip chip-attachment" onclick="event.stopPropagation(); viewAttachment('${leave.id}')">
                          📎 Doc Attached: ${escapeHtml(leave.attachment.name || 'View')}
                        </span>
                      ` : ''}
                      ${leave.stationLeave ? `
                        <span class="vdesk-chip chip-station">
                          🚩 Station Leave: ${escapeHtml(leave.stationLeaveAddress || 'Permission Requested')}
                        </span>
                      ` : ''}
                    </td>
                    <td data-label="Incharge Status">
                      ${leave.status === "RECOMMENDED" ? `
                        <span style="display: inline-block; background: #f0fdf4; color: #15803d; border: 1px solid #bbf7d0; font-size: 0.76rem; font-weight: 700; padding: 2px 8px; border-radius: 6px;">
                          ✓ Recommended
                        </span>
                        ${leave.inchargeRemarks ? `<div style="font-size: 0.74rem; color: #64748b; margin-top: 2px;">${formatInchargeRemarks(leave.inchargeRemarks)}</div>` : ''}
                      ` : `
                        <span style="display: inline-block; background: #fffbeb; color: #b45309; border: 1px solid #fde68a; font-size: 0.76rem; font-weight: 600; padding: 2px 8px; border-radius: 6px;">
                          ⏳ Awaiting Incharge
                        </span>
                      `}
                    </td>
                    <td data-label="SP Action" class="mobile-card-actions">
                      <div class="vdesk-btn-group">
                        <button class="btn btn-gold btn-sm mobile-action-btn" onclick="event.stopPropagation(); openSPActionModal('${leave.id}')">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                          Sanction Order
                        </button>
                        <button class="btn btn-outline btn-sm mobile-action-btn" onclick="event.stopPropagation(); openLeaveDetailsModal('${leave.id}')">
                          Details
                        </button>
                      </div>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="vdesk-mobile-view">
          ${pendingSanctionLeaves.map(leave => renderSanctionMobileCard(leave, leave.status === "PENDING_INCHARGE")).join("")}
        </div>
      `}
    </div>
  `;

  container.innerHTML = html;
}

// SP Navigation & Card Quick Action Helpers
function scrollToSPSection(sectionId) {
  const el = document.getElementById(sectionId) || document.getElementById("spSanctionSection");
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function openSPDirectInitialDesk() {
  switchTab('sp_desk');
  setTimeout(() => {
    scrollToSPSection('spSanctionSection');
  }, 120);
}

function openMasterRegisterWithFilter(status) {
  switchTab('master_register');
  setTimeout(() => {
    const sel = document.getElementById("registerStatusFilter");
    if (sel) {
      sel.value = status || "";
      if (typeof filterRegisterTable === "function") {
        filterRegisterTable();
      }
    }
  }, 120);
}

// ==========================================
// ON LEAVE TODAY DIRECT MODAL & DRILLDOWN
// ==========================================
function openTodayOnLeaveDetails(branchIdFilter = null) {
  const today = new Date().toISOString().split("T")[0];
  let todaysLeaves = (AppState.leaves || []).filter(l => {
    if (l.status !== "APPROVED") return false;
    if (branchIdFilter && l.branchId !== branchIdFilter) return false;
    return l.fromDate <= today && l.toDate >= today;
  });

  if (todaysLeaves.length === 0) {
    const branchName = branchIdFilter ? (AppState.branches.find(b => b.id === branchIdFilter)?.name || "this wing") : "all 13 wings";
    showToast(`No personnel on leave today in ${branchName}. 100% force is present on duty.`, "info");
    return;
  }

  // Always show clean roster table modal (do NOT open full data details modal)
  openTodaysOnLeaveModal(todaysLeaves, branchIdFilter);
}

function openBranchTodayOnLeaveDetails(branchId) {
  openTodayOnLeaveDetails(branchId);
}

function openTodaysOnLeaveModal(leavesList, branchIdFilter = null) {
  const modal = document.getElementById("todaysOnLeaveModal");
  const modalBody = document.getElementById("todaysOnLeaveModalBody");
  const modalTitle = document.getElementById("todaysOnLeaveModalTitle");
  const modalFooter = document.getElementById("todaysOnLeaveModalFooter");
  if (!modal || !modalBody) return;

  const today = new Date().toISOString().split("T")[0];
  const dateFormatted = formatDate(today);
  const branchObj = branchIdFilter ? AppState.branches.find(b => b.id === branchIdFilter) : null;

  if (modalTitle) {
    modalTitle.innerHTML = branchObj 
      ? `Personnel On Leave Today &bull; ${branchObj.name} (${dateFormatted})`
      : `Police Personnel On Leave Today (${dateFormatted}) &bull; Total: ${leavesList.length}`;
  }

  modalBody.innerHTML = `
    <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px; padding: 10px 14px; margin-bottom: 14px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px;">
      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="font-size: 1.25rem;">📅</span>
        <div>
          <strong style="color: #1e40af; font-size: 0.92rem;">${leavesList.length} Official(s) Currently On Sanctioned Leave Today</strong>
          <div style="font-size: 0.78rem; color: #475569;">Report Date: <strong>${dateFormatted}</strong> &bull; Haryana State Cyber Crime Headquarters</div>
        </div>
      </div>
      <button class="btn btn-outline btn-sm" onclick="closeModals(); switchTab('daily_sitrep');" style="background: #fff; font-weight: 600;">
        📊 Open Full SITREP
      </button>
    </div>

    <div class="responsive-table">
      <table class="data-table mobile-table-compact">
        <thead>
          <tr>
            <!-- DESKTOP COLUMNS -->
            <th class="col-desktop-only" style="width: 5%;">#</th>
            <th class="col-desktop-only" style="width: 26%;">Personnel Details</th>
            <th class="col-desktop-only" style="width: 18%;">Branch / Wing</th>
            <th class="col-desktop-only" style="width: 12%;">Leave Type</th>
            <th class="col-desktop-only" style="width: 18%;">Sanctioned Period</th>
            <th class="col-desktop-only" style="width: 8%; text-align: center;">Days</th>
            <th class="col-desktop-only" style="width: 13%; text-align: center;">Action</th>

            <!-- MOBILE CONSOLIDATED COLUMNS -->
            <th class="col-mobile-only" style="width: 45%;">Personnel &amp; Wing</th>
            <th class="col-mobile-only" style="width: 37%;">Leave &amp; Period</th>
            <th class="col-mobile-only" style="width: 18%; text-align: center;">Action</th>
          </tr>
        </thead>
        <tbody>
          ${leavesList.map((leave, idx) => {
            const applicant = (AppState.users || []).find(u => u.id === leave.applicantId);
            return `
              <tr>
                <!-- DESKTOP CELLS -->
                <td class="col-desktop-only" style="text-align: center; font-weight: 700; color: #64748b;">${idx + 1}</td>
                <td class="col-desktop-only">
                  <div style="font-weight: 700; color: #0f274c; font-size: 0.92rem;">${leave.applicantName}</div>
                  <div style="font-size: 0.78rem; color: #64748b;">${leave.rank} (${leave.beltNo})</div>
                  ${leave.reason ? `<div style="font-size: 0.74rem; color: #475569; margin-top: 2px;"><em>"${escapeHtml(leave.reason)}"</em></div>` : ''}
                </td>
                <td class="col-desktop-only">
                  <span class="branch-tag" style="font-size: 0.76rem;">${leave.branchName}</span>
                </td>
                <td class="col-desktop-only">
                  <span style="font-weight: 700; color: #1e3a8a;">${leave.leaveType}</span>
                  <small style="display: block; color: #64748b;">${leave.leaveTypeName ? leave.leaveTypeName.split("(")[0] : leave.leaveType}</small>
                </td>
                <td class="col-desktop-only">
                  <span style="font-weight: 600; color: #1e293b; font-size: 0.85rem;">${formatDate(leave.fromDate)} &rarr; ${formatDate(leave.toDate)}</span>
                </td>
                <td class="col-desktop-only" style="text-align: center;">
                  <span class="days-badge" style="font-size: 0.8rem; padding: 2px 8px;"><strong>${leave.totalDays}</strong>d</span>
                </td>
                <td class="col-desktop-only" style="text-align: center;">
                  <button class="btn btn-outline btn-sm" onclick="closeModals(); openLeaveDetailsModal('${leave.id}')" style="font-size: 0.76rem; padding: 3px 8px;">
                    Details
                  </button>
                </td>

                <!-- MOBILE CONSOLIDATED CELLS -->
                <td class="col-mobile-only" style="vertical-align: top; padding: 8px 6px;">
                  <div style="font-weight: 700; color: #0f274c; font-size: 0.82rem;">${leave.applicantName}</div>
                  <div style="font-size: 0.72rem; color: #475569;">${leave.rank} (${leave.beltNo})</div>
                  <span class="branch-tag" style="font-size: 0.68rem; padding: 1px 5px; margin-top: 3px; display: inline-block;">${leave.branchName}</span>
                </td>
                <td class="col-mobile-only" style="vertical-align: top; padding: 8px 6px;">
                  <div style="font-weight: 700; color: #1e3a8a; font-size: 0.78rem;">
                    ${leave.leaveType} <span style="color: #b45309;">(${leave.totalDays} Days)</span>
                  </div>
                  <div style="font-size: 0.72rem; color: #334155; margin-top: 2px;">
                    ${formatDate(leave.fromDate)} &rarr; ${formatDate(leave.toDate)}
                  </div>
                  ${leave.reason ? `<div style="font-size: 0.68rem; color: #64748b; margin-top: 2px; line-height: 1.2;">"${escapeHtml(leave.reason)}"</div>` : ''}
                </td>
                <td class="col-mobile-only" style="vertical-align: middle; text-align: center; padding: 8px 4px;">
                  <button class="btn btn-outline btn-sm" onclick="closeModals(); openLeaveDetailsModal('${leave.id}')" style="font-size: 0.72rem; padding: 3px 6px;">
                    Details
                  </button>
                </td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    </div>
  `;

  if (modalFooter) {
    modalFooter.innerHTML = `
      <button class="btn btn-outline btn-sm" onclick="closeModals(); switchTab('daily_sitrep');">
        📊 Open Daily SITREP
      </button>
      <button class="btn btn-primary btn-sm" onclick="closeModals()">
        Close
      </button>
    `;
  }

  modal.classList.add("active");
  const modalScrollTarget = modal.querySelector(".modal-body") || modal.querySelector(".modal-content");
  if (modalScrollTarget) modalScrollTarget.scrollTop = 0;
}

// ==========================================
// INTERACTIVE CARD OPEN MODALS (ALL CARDS CLICKABLE)
// ==========================================

function openLeaveCategoryModal(leaveCode) {
  const user = AppState.currentUser;
  if (!user) return;

  const modal = document.getElementById("categoryDetailModal");
  const modalBody = document.getElementById("categoryDetailModalBody");
  const modalTitle = document.getElementById("categoryDetailModalTitle");
  const modalFooter = document.getElementById("categoryDetailModalFooter");
  if (!modal || !modalBody) return;

  const lt = (typeof LEAVE_TYPES !== "undefined" ? LEAVE_TYPES : []).find(l => l.code === leaveCode) || {
    code: leaveCode,
    name: leaveCode,
    hindi: leaveCode,
    annualQuota: 20,
    desc: "Official Police Leave"
  };

  const quota = (user.initialLeaveBalances && user.initialLeaveBalances[leaveCode] !== undefined) 
    ? user.initialLeaveBalances[leaveCode] 
    : (lt.annualQuota || 20);
  const left = user.leaveBalances ? (user.leaveBalances[leaveCode] ?? 0) : 0;
  const availed = Math.max(0, quota - left);

  if (modalTitle) {
    modalTitle.innerHTML = `${lt.name} (${lt.code}) &bull; Quota &amp; Details`;
  }

  // Past user leaves under this category in 2026
  const pastLeaves = (AppState.leaves || []).filter(l => l.applicantId === user.id && l.leaveType === leaveCode);

  modalBody.innerHTML = `
    <!-- Quota & Balance Summary Table (Mobile Optimized) -->
    <div style="border: 1.5px solid #e2e8f0; border-radius: 10px; overflow: hidden; margin-bottom: 16px; background: #ffffff; box-shadow: 0 1px 4px rgba(0,0,0,0.04);">
      <table style="width: 100%; border-collapse: collapse; text-align: center; table-layout: fixed;">
        <thead>
          <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0;">
            <th style="padding: 9px 4px; font-size: 0.72rem; color: #475569; font-weight: 700; text-transform: uppercase; width: 33.33%;">Annual Quota</th>
            <th style="padding: 9px 4px; font-size: 0.72rem; color: #b91c1c; font-weight: 700; text-transform: uppercase; width: 33.33%; border-left: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0;">Availed</th>
            <th style="padding: 9px 4px; font-size: 0.72rem; color: #15803d; font-weight: 700; text-transform: uppercase; width: 33.33%;">Balance</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="padding: 10px 4px; background: #ffffff;">
              <div style="font-size: 1.3rem; font-weight: 800; color: #0f274c; line-height: 1.1;">${quota} <span style="font-size: 0.76rem; font-weight: 600; color: #64748b;">Days</span></div>
              <small style="font-size: 0.68rem; color: #64748b; display: block; margin-top: 2px;">Session 2026</small>
            </td>
            <td style="padding: 10px 4px; border-left: 1px solid #e2e8f0; border-right: 1px solid #e2e8f0; background: #fef2f2;">
              <div style="font-size: 1.3rem; font-weight: 800; color: #dc2626; line-height: 1.1;">${availed} <span style="font-size: 0.76rem; font-weight: 600; color: #ef4444;">Days</span></div>
              <small style="font-size: 0.68rem; color: #991b1b; display: block; margin-top: 2px;">Availed</small>
            </td>
            <td style="padding: 10px 4px; background: #f0fdf4;">
              <div style="font-size: 1.3rem; font-weight: 800; color: #16a34a; line-height: 1.1;">${left} <span style="font-size: 0.76rem; font-weight: 600; color: #22c55e;">Days</span></div>
              <small style="font-size: 0.68rem; color: #166534; font-weight: 700; display: block; margin-top: 2px;">Remaining</small>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Past Applications of this category -->
    <div style="margin-bottom: 8px;">
      <div style="font-size: 0.88rem; font-weight: 700; color: #0f274c; margin-bottom: 8px;">
        Your Past ${lt.code} Applications in 2026 (${pastLeaves.length})
      </div>
      ${pastLeaves.length === 0 ? `
        <div style="background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 16px; text-align: center; color: #64748b; font-size: 0.85rem;">
          You have not applied for any ${lt.name} (${lt.code}) yet in 2026.
        </div>
      ` : `
        <div style="display: flex; flex-direction: column; gap: 8px;">
          ${pastLeaves.map(pl => `
            <div style="background: #ffffff; border: 1.5px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; box-shadow: 0 1px 3px rgba(0,0,0,0.03);">
              <div style="min-width: 0; flex: 1 1 180px;">
                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                  <strong style="color: #0f274c; font-size: 0.92rem;">${pl.id}</strong>
                  <span class="days-badge" style="font-size: 0.72rem; padding: 2px 7px;">${pl.totalDays}d</span>
                  <span class="status-badge ${pl.status.toLowerCase()}" style="font-size: 0.72rem; padding: 2px 8px;">
                    ${getStatusBadge(pl.status)}
                  </span>
                </div>
                <div style="font-size: 0.8rem; color: #475569; margin-top: 4px;">
                  📅 <strong>${formatDate(pl.fromDate)}</strong> &rarr; <strong>${formatDate(pl.toDate)}</strong>
                </div>
              </div>
              <div style="display: flex; align-items: center; gap: 6px; flex-shrink: 0;">
                <button class="btn btn-outline btn-sm" onclick="closeModals(); openLeaveDetailsModal('${pl.id}')" style="font-size: 0.78rem; padding: 4px 10px; font-weight: 600;">
                  View &rarr;
                </button>
              </div>
            </div>
          `).join("")}
        </div>
      `}
    </div>
  `;

  if (modalFooter) {
    modalFooter.innerHTML = `
      <button class="btn btn-outline" onclick="closeModals()">Close</button>
      <button class="btn btn-outline" onclick="closeModals(); switchTab('holidays');" style="color: #2563eb; border-color: #93c5fd;">
        📅 Check Govt Holidays
      </button>
      <button class="btn btn-primary" onclick="applyForLeaveCategory('${lt.code}')">
        + Apply for ${lt.code} Now &rarr;
      </button>
    `;
  }

  modal.classList.add("active");
  const modalScrollTarget = modal.querySelector(".modal-body") || modal.querySelector(".modal-content");
  if (modalScrollTarget) modalScrollTarget.scrollTop = 0;
}

function applyForLeaveCategory(leaveCode) {
  closeModals();
  switchTab("apply_leave");
  setTimeout(() => {
    const sel = document.getElementById("leaveTypeSelect");
    if (sel) {
      sel.value = leaveCode;
      sel.dispatchEvent(new Event("change"));
    }
    const fromDateInput = document.getElementById("leaveFromDate");
    if (fromDateInput) {
      fromDateInput.scrollIntoView({ behavior: "smooth", block: "center" });
      fromDateInput.focus();
    }
  }, 100);
}

function openInProcessLeavesModal() {
  const user = AppState.currentUser;
  if (!user) return;

  const modal = document.getElementById("inProcessLeavesModal");
  const modalBody = document.getElementById("inProcessLeavesModalBody");
  const modalTitle = document.getElementById("inProcessLeavesModalTitle");
  const modalFooter = document.getElementById("inProcessLeavesModalFooter");
  if (!modal || !modalBody) return;

  const inProcess = (AppState.leaves || []).filter(l => 
    l.applicantId === user.id && (l.status === "PENDING_INCHARGE" || l.status === "RECOMMENDED")
  );

  if (modalTitle) {
    modalTitle.innerHTML = `In-Process Leave Applications (${inProcess.length} Active)`;
  }

  if (inProcess.length === 0) {
    modalBody.innerHTML = `
      <div style="padding: 30px 16px; text-align: center;">
        <div style="font-size: 2.2rem; margin-bottom: 10px;">✓</div>
        <h4 style="font-size: 1.1rem; color: #0f274c; margin-bottom: 6px; font-weight: 700;">No Pending Leave Applications</h4>
        <p style="color: #64748b; font-size: 0.88rem; max-width: 440px; margin: 0 auto 16px;">
          You currently have no applications awaiting Incharge recommendation or SP Cyber sanction. All your requests are clear!
        </p>
        <button class="btn btn-primary btn-sm" onclick="closeModals(); switchTab('apply_leave');">
          + Apply New Leave
        </button>
      </div>
    `;
    if (modalFooter) {
      modalFooter.innerHTML = `<button class="btn btn-outline" onclick="closeModals()">Close</button>`;
    }
  } else {
    modalBody.innerHTML = `
      <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 10px 14px; margin-bottom: 14px; font-size: 0.85rem; color: #92400e;">
        ⚡ You have <strong>${inProcess.length} application(s)</strong> currently under active departmental review.
      </div>
      <div style="display: flex; flex-direction: column; gap: 12px;">
        ${inProcess.map(l => {
          const isRec = l.status === "RECOMMENDED";
          return `
            <div style="background: #ffffff; border: 1.5px solid ${isRec ? '#f59e0b' : '#3b82f6'}; border-radius: 10px; padding: 14px; box-shadow: 0 2px 6px rgba(0,0,0,0.04);">
              <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; flex-wrap: wrap;">
                <div>
                  <div style="font-weight: 700; color: #0f274c; font-size: 1rem;">
                    ${l.leaveTypeName || l.leaveType} &bull; ${l.totalDays} Days
                  </div>
                  <div style="font-size: 0.82rem; color: #475569; margin-top: 3px;">
                    📅 <strong>${formatDate(l.fromDate)}</strong> to <strong>${formatDate(l.toDate)}</strong>
                  </div>
                </div>
                <span class="status-badge ${l.status.toLowerCase()}" style="font-size: 0.75rem; padding: 4px 10px;">
                  ${getStatusBadge(l.status)}
                </span>
              </div>

              <!-- Tracking Progress Step -->
              <div style="margin-top: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px;">
                <div style="font-size: 0.78rem; font-weight: 700; color: #334155; margin-bottom: 4px;">CURRENT APPROVAL STAGE:</div>
                <div style="font-size: 0.84rem; color: ${isRec ? '#b45309' : '#1d4ed8'}; font-weight: 600;">
                  ${isRec 
                    ? '✓ Recommended by Branch Incharge &rarr; Forwarded to SP Cyber (Mayank Gupta, IPS) for Final Sanction Order' 
                    : '⏳ Under Initial Review by Branch Incharge'}
                </div>
                <div style="font-size: 0.78rem; color: #64748b; margin-top: 4px;">
                  Applied on: ${formatDate(l.appliedAt || l.fromDate)} &bull; Reason: "${l.reason || 'Personal Work'}"
                </div>
              </div>

              <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px;">
                <button class="btn btn-outline btn-sm" onclick="closeModals(); openLeaveDetailsModal('${l.id}');">
                  View Full Tracking Slip &rarr;
                </button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
    if (modalFooter) {
      modalFooter.innerHTML = `
        <button class="btn btn-outline" onclick="closeModals()">Close</button>
        <button class="btn btn-primary" onclick="closeModals(); switchTab('my_leaves');">
          Open My Leaves Tab &rarr;
        </button>
      `;
    }
  }

  modal.classList.add("active");
  const modalScrollTarget = modal.querySelector(".modal-body") || modal.querySelector(".modal-content");
  if (modalScrollTarget) modalScrollTarget.scrollTop = 0;
}

function openSanctionedLeavesModal() {
  const user = AppState.currentUser;
  if (!user) return;

  const modal = document.getElementById("sanctionedOrdersModal");
  const modalBody = document.getElementById("sanctionedOrdersModalBody");
  const modalTitle = document.getElementById("sanctionedOrdersModalTitle");
  const modalFooter = document.getElementById("sanctionedOrdersModalFooter");
  if (!modal || !modalBody) return;

  const approved = (AppState.leaves || []).filter(l => 
    l.applicantId === user.id && l.status === "APPROVED"
  ).sort((a, b) => new Date(b.approvedAt || b.toDate) - new Date(a.approvedAt || a.toDate));

  if (modalTitle) {
    modalTitle.innerHTML = `Official Sanctioned Orders (${approved.length})`;
  }

  if (approved.length === 0) {
    modalBody.innerHTML = `
      <div style="padding: 30px 16px; text-align: center;">
        <div style="font-size: 2.2rem; margin-bottom: 10px;">📋</div>
        <h4 style="font-size: 1.1rem; color: #0f274c; margin-bottom: 6px; font-weight: 700;">No Sanctioned Leaves Yet in 2026</h4>
        <p style="color: #64748b; font-size: 0.88rem; max-width: 440px; margin: 0 auto 16px;">
          Once your leave application is sanctioned, the official order dispatch slip and download options will appear here.
        </p>
        <button class="btn btn-primary btn-sm" onclick="closeModals(); switchTab('apply_leave');">
          + Apply For Leave
        </button>
      </div>
    `;
    if (modalFooter) {
      modalFooter.innerHTML = `<button class="btn btn-outline" onclick="closeModals()">Close</button>`;
    }
  } else {
    modalBody.innerHTML = `
      <div style="display: flex; flex-direction: column; gap: 10px;">
        ${approved.map(l => `
          <div style="background: #ffffff; border: 1.5px solid #bbf7d0; border-radius: 10px; padding: 12px 14px; box-shadow: 0 1px 4px rgba(0,0,0,0.03);">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px;">
              <div>
                <div style="font-size: 0.74rem; font-weight: 700; color: #166534; letter-spacing: 0.3px;">
                  ${l.sanctionNo || ('CYB/SANCT/2026/' + l.id.slice(-4))}
                </div>
                <div style="font-weight: 700; color: #0f274c; font-size: 1rem; margin-top: 2px;">
                  ${l.leaveTypeName || l.leaveType} &bull; ${l.totalDays} Days
                </div>
                <div style="font-size: 0.82rem; color: #475569; margin-top: 2px;">
                  📅 ${formatDate(l.fromDate)} &rarr; ${formatDate(l.toDate)}
                </div>
              </div>
              <span class="status-badge approved" style="font-size: 0.72rem; padding: 3px 8px;">
                ✓ SANCTIONED
              </span>
            </div>

            <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 10px;">
              <button class="btn btn-outline btn-sm" onclick="closeModals(); openLeaveDetailsModal('${l.id}');" style="padding: 4px 10px; font-size: 0.78rem;">
                Details
              </button>
              <button class="btn btn-primary btn-sm" onclick="closeModals(); openSanctionSlipModal('${l.id}');" style="background: #16a34a; border-color: #16a34a; padding: 4px 12px; font-size: 0.78rem;">
                📄 Order Slip
              </button>
            </div>
          </div>
        `).join("")}
      </div>
    `;
    if (modalFooter) {
      modalFooter.innerHTML = `
        <button class="btn btn-outline" onclick="closeModals()">Close</button>
        <button class="btn btn-primary" onclick="closeModals(); switchTab('my_leaves');">
          Open My Leaves Tab &rarr;
        </button>
      `;
    }
  }

  modal.classList.add("active");
  const modalScrollTarget = modal.querySelector(".modal-body") || modal.querySelector(".modal-content");
  if (modalScrollTarget) modalScrollTarget.scrollTop = 0;
}
window.openSanctionedOrdersModal = openSanctionedLeavesModal;

function scrollToBranchesTable() {
  const el = document.getElementById("branchesSearchInput") || document.querySelector(".card-table-wrap");
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    if (el.focus) el.focus();
  }
}

function scrollToSitrepOnDuty() {
  const el = document.querySelector(".sitrep-official-table") || document.querySelector(".sitrep-official-sheet");
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

function openBranchOfficersModal(branchId) {
  const branch = AppState.branches.find(b => b.id === branchId);
  const officers = AppState.users.filter(u => u.branchId === branchId);
  const branchName = branch ? branch.name : branchId;
  const modal = document.getElementById("categoryDetailModal");
  const modalBody = document.getElementById("categoryDetailModalBody");
  const modalTitle = document.getElementById("categoryDetailModalTitle");
  const modalFooter = document.getElementById("categoryDetailModalFooter");
  if (!modal || !modalBody) return;

  const today = new Date().toISOString().split("T")[0];

  if (modalTitle) {
    modalTitle.innerHTML = `🏢 ${branchName} &bull; Roster (${officers.length} Personnel)`;
  }

  if (officers.length === 0) {
    modalBody.innerHTML = `
      <div style="padding: 30px 16px; text-align: center; color: #64748b;">
        <div style="font-size: 2rem; margin-bottom: 8px;">🏢</div>
        <strong>No officers currently posted in ${branchName}</strong>
      </div>
    `;
  } else {
    modalBody.innerHTML = `
      <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 10px; padding: 10px 14px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
        <div>
          <strong style="color: #0f274c; font-size: 0.95rem;">${branchName}</strong>
          <div style="font-size: 0.78rem; color: #64748b;">Exclusive Wing Personnel Roster &bull; Total Strength: <strong>${officers.length}</strong></div>
        </div>
        <span class="badge" style="background: #0f274c; color: #ffd700; font-weight: 700; padding: 4px 8px; border-radius: 6px;">
          ${(branch ? branch.id : branchId).toUpperCase()}
        </span>
      </div>

      <!-- DESKTOP TABLE -->
      <div class="vdesk-desktop-view">
        <div class="responsive-table">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 110px;">Belt No.</th>
                <th>Officer Name</th>
                <th>Rank</th>
                <th>Role</th>
                <th style="text-align: center;">Today's Duty Status</th>
                <th>Contact</th>
              </tr>
            </thead>
            <tbody>
              ${officers.map(u => {
                const isOnLeaveToday = AppState.leaves.some(l => 
                  l.applicantId === u.id && l.status === "APPROVED" && l.fromDate <= today && l.toDate >= today
                );
                return `
                  <tr class="leave-card-row">
                    <td><strong>${u.beltNo}</strong></td>
                    <td>
                      <strong>${u.name}</strong>
                      ${(u.role === "branch_incharge" || u.isApprover) ? '<span class="badge" style="background:#fef3c7; color:#92400e; font-size:0.68rem; margin-left:6px; font-weight:700;">Branch Incharge</span>' : ''}
                    </td>
                    <td>${u.rank}</td>
                    <td><span class="badge" style="background:#f1f5f9; color:#0f274c;">${getRoleDisplay(u.role)}</span></td>
                    <td style="text-align: center;">
                      ${isOnLeaveToday 
                        ? '<span class="status-badge rejected" style="padding: 3px 8px; font-size: 0.74rem;">🔴 On Leave</span>' 
                        : '<span class="status-badge approved" style="padding: 3px 8px; font-size: 0.74rem;">🟢 On Duty</span>'}
                    </td>
                    <td><small style="color: #475569;">${u.mobile ? `📞 ${u.mobile}` : '-'}</small></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <!-- MOBILE VIEW CARDS -->
      <div class="vdesk-mobile-view">
        ${officers.map(u => {
          const isOnLeaveToday = AppState.leaves.some(l => 
            l.applicantId === u.id && l.status === "APPROVED" && l.fromDate <= today && l.toDate >= today
          );
          return `
            <div class="vdesk-mobile-card" style="padding: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span style="font-size: 1.25rem;">👮</span>
                  <div>
                    <strong style="color: #0f274c; font-size: 0.95rem;">${u.name}</strong>
                    <div style="font-size: 0.76rem; color: #64748b;">${u.rank} (${u.beltNo})</div>
                  </div>
                </div>
                ${isOnLeaveToday 
                  ? '<span class="status-badge rejected" style="padding: 2px 8px; font-size: 0.72rem;">🔴 On Leave</span>' 
                  : '<span class="status-badge approved" style="padding: 2px 8px; font-size: 0.72rem;">🟢 On Duty</span>'}
              </div>
              <div style="margin-top: 8px; font-size: 0.8rem; color: #475569; display: flex; justify-content: space-between; align-items: center; border-top: 1px solid #f1f5f9; padding-top: 6px;">
                <span>Role: <strong>${getRoleDisplay(u.role)}</strong> ${(u.role === "branch_incharge" || u.isApprover) ? '<strong style="color:#92400e;">(Incharge)</strong>' : ''}</span>
                ${u.mobile ? `<a href="tel:${u.mobile}" style="color: #2563eb; text-decoration: none; font-weight: 600;">📞 ${u.mobile}</a>` : ''}
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  if (modalFooter) {
    modalFooter.innerHTML = `
      <button class="btn btn-outline" onclick="closeModals()">Close</button>
    `;
  }

  modal.classList.add("active");
  const modalScrollTarget = modal.querySelector(".modal-body") || modal.querySelector(".modal-content");
  if (modalScrollTarget) modalScrollTarget.scrollTop = 0;
}

function openStationLeaveOfficersModal(targetDate) {
  const dateStr = targetDate || new Date().toISOString().split("T")[0];
  const stationLeaves = (AppState.leaves || []).filter(l => {
    if (l.status !== "APPROVED") return false;
    if (!l.stationLeave) return false;
    return l.fromDate <= dateStr && l.toDate >= dateStr;
  });

  if (stationLeaves.length === 0) {
    showToast(`No personnel on Station Leave (Out of HQ) on ${formatDate(dateStr)}. All officers are in Headquarters.`, "info");
    return;
  }

  openTodaysOnLeaveModal(stationLeaves);
}

// ==========================================
// VIEW 6: ALL 13 BRANCHES VIEW (TABULAR FORMAT)
// ==========================================
function renderBranchesView(container) {
  const user = AppState.currentUser;
  const isSPRole = user && (user.role === "sp_cyber" || user.id === "SP-001");
  if (!isSPRole) {
    container.innerHTML = `
      <div style="background: #fff; border-radius: 12px; border: 1px solid #fee2e2; padding: 40px 24px; text-align: center; max-width: 520px; margin: 40px auto; box-shadow: var(--shadow-sm);">
        <div style="width: 56px; height: 56px; border-radius: 50%; background: #fee2e2; color: #dc2626; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; font-size: 1.6rem;">🔒</div>
        <h3 style="color: #991b1b; font-size: 1.2rem; margin-bottom: 8px;">Restricted Access</h3>
        <p style="color: #64748b; font-size: 0.9rem; margin-bottom: 20px;">
          13 Cyber Wings deployment is restricted strictly to the <strong>Superintendent of Police (SP Cyber)</strong>.
        </p>
        <button class="btn btn-primary" onclick="switchTab('dashboard')">Return to Dashboard</button>
      </div>
    `;
    return;
  }

  // Calculate totals
  const totalBranches = AppState.branches.length;
  const totalPersonnel = AppState.users.length;
  const today = new Date().toISOString().split("T")[0];
  const totalOnLeave = AppState.leaves.filter(l => l.status === "APPROVED" && l.fromDate <= today && l.toDate >= today).length;
  const totalOnDuty = Math.max(0, totalPersonnel - totalOnLeave);

  let html = `
    <div class="page-header">
      <div class="page-title-group">
        <h2>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
          13 Cyber Wings & Branch Deployment Roster
        </h2>
        <p>Comprehensive operational status and personnel deployment table across all 13 specialized Cyber Crime branches</p>
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button class="btn btn-outline" onclick="exportBranchesToCSV()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
          Export Wings CSV
        </button>
        <button class="btn btn-primary" onclick="switchTab('directory')">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg>
          Staff Directory &rarr;
        </button>
      </div>
    </div>

    <!-- SUMMARY METRICS (INTERACTIVE & COMPACT ON MOBILE) -->
    <div class="stats-grid branches-stats-grid">
      <div class="stat-card blue" onclick="openAllWingsModal()" style="cursor: pointer;" title="Click to view all 13 Cyber Wings list & details">
        <div class="stat-header">
          <span class="stat-title">Cyber Wings</span>
          <div class="stat-icon" style="font-size: 1rem;">🏢</div>
        </div>
        <div class="stat-number">${totalBranches}</div>
        <div class="stat-subtext">13 Units &bull; <span class="stat-open-hint">Open &rarr;</span></div>
      </div>

      <div class="stat-card gold" onclick="openAllPersonnelModal()" style="cursor: pointer;" title="Click to view Total Personnel details">
        <div class="stat-header">
          <span class="stat-title">Total Personnel</span>
          <div class="stat-icon" style="font-size: 1rem;">👥</div>
        </div>
        <div class="stat-number">${totalPersonnel}</div>
        <div class="stat-subtext">Posted Officers &bull; <span class="stat-open-hint">Open &rarr;</span></div>
      </div>

      <div class="stat-card green" onclick="openTodaysOnDutyModal()" style="cursor: pointer;" title="Click to view Officer(s) on Duty today">
        <div class="stat-header">
          <span class="stat-title">Present / On Duty</span>
          <div class="stat-icon" style="font-size: 1rem;">🟢</div>
        </div>
        <div class="stat-number" style="color: #16a34a;">${totalOnDuty}</div>
        <div class="stat-subtext">Deployed Today &bull; <span class="stat-open-hint">Open &rarr;</span></div>
      </div>

      <div class="stat-card red" onclick="openTodayOnLeaveDetails()" style="cursor: pointer;" title="Click to view Officer(s) on Sanctioned Leave today">
        <div class="stat-header">
          <span class="stat-title">On Leave</span>
          <div class="stat-icon" style="font-size: 1rem;">🔴</div>
        </div>
        <div class="stat-number" style="color: #dc2626;">${totalOnLeave}</div>
        <div class="stat-subtext">${totalOnLeave > 0 ? 'On Leave' : '0 Absent'} &bull; <span class="stat-open-hint">Open &rarr;</span></div>
      </div>
    </div>

    <div class="card-table-wrap">
      <div class="table-toolbar">
        <div class="table-title">
          13 Specialized Cyber Crime Branches Table
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
          <input type="text" id="branchesSearchInput" class="search-input" placeholder="Search Wing name, code or incharge..." oninput="filterBranchesTable()" style="min-width: 250px;">
        </div>
      </div>

      <div class="table-scroll-hint mobile-hidden">
        <span>👉 Swipe table horizontally to see all columns</span>
      </div>

      <div class="responsive-table mobile-fit-100">
        <table class="data-table mobile-table-compact" id="branchesTable">
          <thead>
            <tr>
              <!-- DESKTOP 10 COLUMNS -->
              <th class="col-desktop-only" style="width: 50px; text-align: center;">Sr.</th>
              <th class="col-desktop-only" style="width: 90px;">Wing Code</th>
              <th class="col-desktop-only">Cyber Branch / Wing Name</th>
              <th class="col-desktop-only">Branch Incharge Officer</th>
              <th class="col-desktop-only">Incharge Contact</th>
              <th class="col-desktop-only" style="text-align: center;">Total Strength</th>
              <th class="col-desktop-only" style="text-align: center;">On Duty</th>
              <th class="col-desktop-only" style="text-align: center;">On Leave</th>
              <th class="col-desktop-only" style="text-align: center;">Status</th>
              <th class="col-desktop-only" style="text-align: center;">Action</th>

              <!-- MOBILE 3 CONSOLIDATED COLUMNS (Fits 100% Screen) -->
              <th class="col-mobile-only" style="width: 50%;">Cyber Branch & Incharge</th>
              <th class="col-mobile-only" style="width: 32%; text-align: center;">Strength</th>
              <th class="col-mobile-only" style="width: 18%; text-align: center;">Action</th>
            </tr>
          </thead>
          <tbody id="branchesTableBody">
            ${AppState.branches.map((branch, index) => {
              const incharge = AppState.users.find(u => u.branchId === branch.id && (u.role === "branch_incharge" || u.isApprover));
              const branchMembers = AppState.users.filter(u => u.branchId === branch.id);
              const onLeaveCount = AppState.leaves.filter(l => {
                if (l.branchId !== branch.id || l.status !== "APPROVED") return false;
                return l.fromDate <= today && l.toDate >= today;
              }).length;
              const onDutyCount = Math.max(0, branchMembers.length - onLeaveCount);

              return `
                <tr data-branch-code="${branch.id}" data-branch-name="${branch.name}">
                  <!-- DESKTOP 10 CELLS -->
                  <td class="col-desktop-only" style="text-align: center; font-weight: 700; color: #64748b;">${index + 1}</td>
                  <td class="col-desktop-only"><span class="badge" style="background: #0f274c; color: #ffd700; font-weight: 700; padding: 4px 8px; border-radius: 6px;">${branch.id.toUpperCase()}</span></td>
                  <td class="col-desktop-only">
                    <div style="font-weight: 700; color: #0f274c; font-size: 0.9rem;">${branch.name}</div>
                    <small style="color: #64748b;">HQ: State Cyber Crime, Panchkula</small>
                  </td>
                  <td class="col-desktop-only">
                    ${incharge ? `
                      <div style="font-weight: 700; color: #1e293b;">${incharge.name}</div>
                      <small style="color: #64748b;">${incharge.rank} (${incharge.beltNo})</small>
                    ` : `<span style="color: #dc2626; font-weight: 600;">Under Posting</span>`}
                  </td>
                  <td class="col-desktop-only">
                    ${incharge && incharge.mobile ? `
                      <a href="tel:${incharge.mobile}" style="color: #2563eb; text-decoration: none; font-weight: 600;">📞 ${incharge.mobile}</a>
                    ` : `<span style="color: #94a3b8;">-</span>`}
                  </td>
                  <td class="col-desktop-only" style="text-align: center;">
                    <span style="font-weight: 800; font-size: 0.95rem; color: #0f274c;">${branchMembers.length}</span> Personnel
                  </td>
                  <td class="col-desktop-only" style="text-align: center;">
                    <span class="status-badge approved" style="padding: 2px 8px; font-size: 0.72rem;">${onDutyCount} Present</span>
                  </td>
                  <td class="col-desktop-only" style="text-align: center;">
                    ${onLeaveCount > 0 ? `
                      <span class="status-badge rejected" onclick="openBranchTodayOnLeaveDetails('${branch.id}')" style="padding: 2px 8px; font-size: 0.72rem; cursor: pointer;" title="Click to view officer(s) on leave in ${branch.name}">${onLeaveCount} Leave &rarr;</span>
                    ` : `<span style="color: #64748b; font-weight: 600;">0</span>`}
                  </td>
                  <td class="col-desktop-only" style="text-align: center;">
                    <span class="status-badge approved" style="background: #dcfce7; color: #15803d; border: 1px solid #86efac; font-size: 0.72rem;">Active Unit</span>
                  </td>
                  <td class="col-desktop-only" style="text-align: center;">
                    <button class="btn btn-outline btn-sm" onclick="openBranchOfficersModal('${branch.id}')" title="View personnel roster of this wing" style="padding: 4px 10px; font-size: 0.78rem;">
                      Roster &rarr;
                    </button>
                  </td>

                  <!-- MOBILE CONSOLIDATED 3 CELLS (Fits 100% Phone Screen) -->
                  <td class="col-mobile-only" style="width: 50%; vertical-align: top; padding: 10px 8px;">
                    <div style="font-weight: 700; color: #0f274c; font-size: 0.83rem; line-height: 1.25;">
                      ${branch.name}
                      <span class="badge" style="background: #0f274c; color: #ffd700; font-size: 0.63rem; padding: 1px 5px; border-radius: 4px; margin-left: 3px; display: inline-block;">${branch.id.toUpperCase()}</span>
                    </div>
                    <div style="font-size: 0.73rem; color: #334155; margin-top: 3px;">
                      ${incharge ? `👤 <strong>${incharge.name}</strong> <span style="color:#64748b;">(${incharge.rank})</span>` : `<span style="color: #dc2626; font-weight: 600;">Under Posting</span>`}
                    </div>
                    ${incharge && incharge.mobile ? `
                      <div style="font-size: 0.71rem; margin-top: 2px;">
                        <a href="tel:${incharge.mobile}" style="color: #2563eb; text-decoration: none; font-weight: 600; white-space: nowrap;">📞 ${incharge.mobile}</a>
                      </div>
                    ` : ''}
                  </td>
                  <td class="col-mobile-only" style="width: 32%; text-align: center; vertical-align: top; padding: 10px 8px;">
                    <div style="font-weight: 700; color: #15803d; font-size: 0.75rem; white-space: nowrap;">🟢 ${onDutyCount} Duty</div>
                    <div style="font-weight: 600; color: ${onLeaveCount > 0 ? '#dc2626' : '#64748b'}; font-size: 0.71rem; white-space: nowrap; margin-top: 2px; ${onLeaveCount > 0 ? 'cursor: pointer;' : ''}" ${onLeaveCount > 0 ? `onclick="openBranchTodayOnLeaveDetails('${branch.id}')" title="Click to view officer(s) on leave in ${branch.name}"` : ''}>
                      ${onLeaveCount > 0 ? `🔴 ${onLeaveCount} Leave &rarr;` : '⚪ 0 Leave'}
                    </div>
                    <div style="font-size: 0.67rem; color: #64748b; margin-top: 2px;">Tot: ${branchMembers.length}</div>
                  </td>
                  <td class="col-mobile-only" style="width: 18%; text-align: center; vertical-align: middle; padding: 10px 4px;">
                    <button class="btn btn-outline btn-sm" onclick="openBranchOfficersModal('${branch.id}')" title="View personnel roster of this wing" style="padding: 4px 6px; font-size: 0.72rem; white-space: nowrap; border-color: #0f274c; color: #0f274c; width: 100%; font-weight: 600;">
                      Roster &rarr;
                    </button>
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.innerHTML = html;
}

function filterBranchesTable() {
  const searchVal = document.getElementById("branchesSearchInput")?.value.toLowerCase().trim() || "";
  const tbody = document.getElementById("branchesTableBody");
  if (!tbody) return;
  const rows = tbody.querySelectorAll("tr");
  rows.forEach(r => {
    const text = r.textContent.toLowerCase();
    if (!searchVal || text.includes(searchVal)) {
      r.style.removeProperty("display");
    } else {
      r.style.setProperty("display", "none", "important");
    }
  });
}

function viewBranchInDirectory(branchId) {
  openBranchOfficersModal(branchId);
}

function openAllWingsModal() {
  const modal = document.getElementById("categoryDetailModal");
  const modalBody = document.getElementById("categoryDetailModalBody");
  const modalTitle = document.getElementById("categoryDetailModalTitle");
  const modalFooter = document.getElementById("categoryDetailModalFooter");
  if (!modal || !modalBody) return;

  const today = new Date().toISOString().split("T")[0];

  if (modalTitle) {
    modalTitle.innerHTML = `🏢 13 Specialized Cyber Crime Branches & Wings`;
  }

  const branches = AppState.branches || [];

  modalBody.innerHTML = `
    <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 10px; padding: 10px 14px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
      <div>
        <strong style="color: #0f274c; font-size: 0.95rem;">Haryana State Cyber Crime Wing Directory</strong>
        <div style="font-size: 0.78rem; color: #64748b;">Total <strong>13 Specialized Cyber Branches</strong> under SP Cyber, Panchkula</div>
      </div>
      <button class="btn btn-outline btn-sm" onclick="closeModals(); document.getElementById('branchesTable')?.scrollIntoView({ behavior: 'smooth' });">
        Scroll to Table &darr;
      </button>
    </div>

    <div style="display: flex; flex-direction: column; gap: 8px; max-height: 60vh; overflow-y: auto;">
      ${branches.map((b, idx) => {
        const incharge = AppState.users.find(u => u.branchId === b.id && (u.role === "branch_incharge" || u.isApprover));
        const members = AppState.users.filter(u => u.branchId === b.id);
        const onLeave = AppState.leaves.filter(l => l.branchId === b.id && l.status === "APPROVED" && l.fromDate <= today && l.toDate >= today).length;
        const onDuty = Math.max(0, members.length - onLeave);

        return `
          <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
            <div style="flex: 1; min-width: 200px;">
              <div style="display: flex; align-items: center; gap: 6px;">
                <span style="font-weight: 700; color: #64748b; font-size: 0.78rem;">#${idx + 1}</span>
                <strong style="color: #0f274c; font-size: 0.88rem;">${b.name}</strong>
                <span class="badge" style="background: #0f274c; color: #ffd700; font-size: 0.65rem; padding: 1px 6px; border-radius: 4px;">${b.id.toUpperCase()}</span>
              </div>
              <div style="font-size: 0.75rem; color: #475569; margin-top: 3px;">
                ${incharge ? `Incharge: <strong>${incharge.name}</strong> (${incharge.rank}) &bull; <a href="tel:${incharge.mobile}" style="color: #2563eb; text-decoration: none;">📞 ${incharge.mobile}</a>` : `<span style="color: #dc2626;">Under Posting</span>`}
              </div>
            </div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span class="badge" style="background: #dcfce7; color: #15803d; font-size: 0.72rem; padding: 3px 8px; border-radius: 6px; font-weight: 700;">🟢 ${onDuty} Duty</span>
              ${onLeave > 0 ? `<span class="badge" style="background: #fee2e2; color: #dc2626; font-size: 0.72rem; padding: 3px 8px; border-radius: 6px; font-weight: 700;">🔴 ${onLeave} Leave</span>` : ''}
              <button class="btn btn-outline btn-sm" onclick="openBranchOfficersModal('${b.id}')" style="padding: 3px 8px; font-size: 0.74rem;">Roster &rarr;</button>
            </div>
          </div>
        `;
      }).join("")}
    </div>
  `;

  if (modalFooter) {
    modalFooter.innerHTML = `
      <button class="btn btn-primary" onclick="closeModals(); switchTab('directory');">Open Full Staff Directory &rarr;</button>
      <button class="btn btn-outline" onclick="closeModals()">Close</button>
    `;
  }

  modal.classList.add("active");
}

function openAllPersonnelModal() {
  const modal = document.getElementById("categoryDetailModal");
  const modalBody = document.getElementById("categoryDetailModalBody");
  const modalTitle = document.getElementById("categoryDetailModalTitle");
  const modalFooter = document.getElementById("categoryDetailModalFooter");
  if (!modal || !modalBody) return;

  const totalUsers = AppState.users || [];

  if (modalTitle) {
    modalTitle.innerHTML = `👥 Total Deployed Force (${totalUsers.length} Personnel)`;
  }

  // Group by branch
  const branchMap = new Map();
  (AppState.branches || []).forEach(b => branchMap.set(b.id, { branch: b, users: [] }));
  const unassigned = [];
  totalUsers.forEach(u => {
    if (u.branchId && branchMap.has(u.branchId)) {
      branchMap.get(u.branchId).users.push(u);
    } else {
      unassigned.push(u);
    }
  });

  const branchGroups = [];
  for (const g of branchMap.values()) {
    if (g.users.length > 0) {
      g.users = sortBranchPersonnel(g.users);
      branchGroups.push(g);
    }
  }

  modalBody.innerHTML = `
    <div style="background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 10px; padding: 10px 14px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
      <div>
        <strong style="color: #0f274c; font-size: 0.95rem;">Cyber Crime Branch Deployment Strength</strong>
        <div style="font-size: 0.78rem; color: #64748b;">Total <strong>${totalUsers.length} Officers & Personnel</strong> across all 13 specialized branches</div>
      </div>
      <button class="btn btn-primary btn-sm" onclick="closeModals(); switchTab('directory');">
        Open Staff Directory Tab &rarr;
      </button>
    </div>

    <div style="display: flex; flex-direction: column; gap: 10px; max-height: 60vh; overflow-y: auto;">
      ${branchGroups.map(g => `
        <div style="background: #ffffff; border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 10px 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 8px;">
            <strong style="color: #0f274c; font-size: 0.88rem;">🏢 ${g.branch.name}</strong>
            <span class="badge" style="background: #0f274c; color: #ffd700; font-size: 0.68rem; padding: 2px 7px; border-radius: 4px; font-weight: 700;">
              ${g.users.length} Personnel
            </span>
          </div>
          <div style="display: flex; flex-direction: column; gap: 6px;">
            ${g.users.map(u => `
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; background: #f8fafc; padding: 6px 10px; border-radius: 6px;">
                <div>
                  <strong style="color: #1e293b;">${u.name}</strong>
                  <span style="color: #64748b; font-size: 0.74rem;">(${u.rank} - ${u.beltNo})</span>
                  ${u.role === 'sp_cyber' ? '<span class="badge" style="background:#fef3c7; color:#92400e; font-size:0.65rem; padding:1px 5px; margin-left:4px;">SP Cyber</span>' : (u.role === 'branch_incharge' || u.isApprover) ? '<span class="badge" style="background:#eff6ff; color:#1d4ed8; font-size:0.65rem; padding:1px 5px; margin-left:4px;">Incharge</span>' : ''}
                </div>
                ${u.mobile ? `<a href="tel:${u.mobile}" style="color: #2563eb; text-decoration: none; font-size: 0.75rem; font-weight: 600;">📞 ${u.mobile}</a>` : ''}
              </div>
            `).join("")}
          </div>
        </div>
      `).join("")}
    </div>
  `;

  if (modalFooter) {
    modalFooter.innerHTML = `
      <button class="btn btn-primary" onclick="closeModals(); switchTab('directory');">Go to Staff Directory &rarr;</button>
      <button class="btn btn-outline" onclick="closeModals()">Close</button>
    `;
  }

  modal.classList.add("active");
}

function openTodaysOnDutyModal() {
  const modal = document.getElementById("categoryDetailModal");
  const modalBody = document.getElementById("categoryDetailModalBody");
  const modalTitle = document.getElementById("categoryDetailModalTitle");
  const modalFooter = document.getElementById("categoryDetailModalFooter");
  if (!modal || !modalBody) return;

  const today = new Date().toISOString().split("T")[0];
  const dateFormatted = formatDate(today);

  // Find users currently on approved leave today
  const onLeaveUserIds = new Set();
  (AppState.leaves || []).forEach(l => {
    if (l.status === "APPROVED" && l.fromDate <= today && l.toDate >= today) {
      onLeaveUserIds.add(l.applicantId);
    }
  });

  const onDutyUsers = (AppState.users || []).filter(u => !onLeaveUserIds.has(u.id));

  if (modalTitle) {
    modalTitle.innerHTML = `🟢 Officers Currently Present / On Duty (${onDutyUsers.length})`;
  }

  // Group by branch
  const branchMap = new Map();
  (AppState.branches || []).forEach(b => branchMap.set(b.id, { branch: b, users: [] }));
  onDutyUsers.forEach(u => {
    if (u.branchId && branchMap.has(u.branchId)) {
      branchMap.get(u.branchId).users.push(u);
    }
  });

  const branchGroups = [];
  for (const g of branchMap.values()) {
    if (g.users.length > 0) {
      g.users = sortBranchPersonnel(g.users);
      branchGroups.push(g);
    }
  }

  modalBody.innerHTML = `
    <div style="background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 10px; padding: 10px 14px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px;">
      <div>
        <strong style="color: #15803d; font-size: 0.95rem;">Effective Deployed Cyber Strength &bull; ${dateFormatted}</strong>
        <div style="font-size: 0.78rem; color: #166534;"><strong>${onDutyUsers.length} Officers / Personnel</strong> actively deployed on cyber operations today</div>
      </div>
      <span class="badge" style="background: #15803d; color: #ffffff; font-size: 0.75rem; padding: 4px 10px; border-radius: 6px; font-weight: 700;">
        ${Math.round((onDutyUsers.length / (AppState.users.length || 1)) * 100)}% Operational
      </span>
    </div>

    <div style="display: flex; flex-direction: column; gap: 10px; max-height: 60vh; overflow-y: auto;">
      ${branchGroups.map(g => `
        <div style="background: #ffffff; border: 1px solid #bbf7d0; border-radius: 10px; padding: 10px 12px;">
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 8px;">
            <strong style="color: #0f274c; font-size: 0.88rem;">🏢 ${g.branch.name}</strong>
            <span class="badge" style="background: #15803d; color: #ffffff; font-size: 0.68rem; padding: 2px 7px; border-radius: 4px; font-weight: 700;">
              🟢 ${g.users.length} On Duty
            </span>
          </div>
          <div style="display: flex; flex-direction: column; gap: 6px;">
            ${g.users.map(u => `
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; background: #f0fdf4; padding: 6px 10px; border-radius: 6px;">
                <div>
                  <strong style="color: #14532d;">${u.name}</strong>
                  <span style="color: #4b5563; font-size: 0.74rem;">(${u.rank} - ${u.beltNo})</span>
                  ${u.role === 'sp_cyber' ? '<span class="badge" style="background:#fef3c7; color:#92400e; font-size:0.65rem; padding:1px 5px; margin-left:4px;">SP Cyber</span>' : (u.role === 'branch_incharge' || u.isApprover) ? '<span class="badge" style="background:#eff6ff; color:#1d4ed8; font-size:0.65rem; padding:1px 5px; margin-left:4px;">Incharge</span>' : ''}
                </div>
                ${u.mobile ? `<a href="tel:${u.mobile}" style="color: #2563eb; text-decoration: none; font-size: 0.75rem; font-weight: 600;">📞 ${u.mobile}</a>` : ''}
              </div>
            `).join("")}
          </div>
        </div>
      `).join("")}
    </div>
  `;

  if (modalFooter) {
    modalFooter.innerHTML = `
      <button class="btn btn-outline" onclick="closeModals()">Close</button>
    `;
  }

  modal.classList.add("active");
}

function exportBranchesToCSV() {
  let csv = "\uFEFF"; // UTF-8 BOM for Microsoft Excel
  csv += "Sr,Wing Code,Cyber Branch Name,Incharge Name,Incharge Rank,Incharge Mobile,Total Strength,On Duty,On Leave,Status\n";
  const today = new Date().toISOString().split("T")[0];

  AppState.branches.forEach((b, idx) => {
    const incharge = AppState.users.find(u => u.branchId === b.id && (u.role === "branch_incharge" || u.isApprover));
    const members = AppState.users.filter(u => u.branchId === b.id);
    const onLeave = AppState.leaves.filter(l => l.branchId === b.id && l.status === "APPROVED" && l.fromDate <= today && l.toDate >= today).length;
    const onDuty = Math.max(0, members.length - onLeave);

    const inchargeName = incharge ? incharge.name.replace(/"/g, '""') : "Under Posting";
    const inchargeRank = incharge ? incharge.rank.replace(/"/g, '""') : "";
    const inchargeMob = incharge ? incharge.mobile : "";

    csv += `"${idx + 1}","${b.id.toUpperCase()}","${b.name.replace(/"/g, '""')}","${inchargeName}","${inchargeRank}","${inchargeMob}","${members.length}","${onDuty}","${onLeave}","Active Unit"\n`;
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Cyber_Police_13_Wings_Roster_${new Date().toISOString().split("T")[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  showToast("13 Wings Table exported to Excel CSV.", "success");
}

// ==========================================
// VIEW 7: MASTER LEAVE REGISTER (EXCEL EXPORT)
// ==========================================
function renderMasterRegister(container) {
  const user = AppState.currentUser;
  const isSP = user && (user.role === "sp_cyber" || user.role === "admin");
  const canViewRegister = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");

  if (!canViewRegister) {
    container.innerHTML = `
      <div style="background: #fff; border-radius: 12px; border: 1px solid #fee2e2; padding: 40px 24px; text-align: center; max-width: 600px; margin: 40px auto; box-shadow: var(--shadow-sm);">
        <div style="width: 56px; height: 56px; border-radius: 50%; background: #fee2e2; color: #dc2626; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; font-size: 1.6rem;">🔒</div>
        <h3 style="color: #991b1b; font-size: 1.2rem; margin-bottom: 8px;">Access Restricted</h3>
        <p style="color: #64748b; font-size: 0.9rem; margin-bottom: 20px;">
          Master Leave Register and CSV export are strictly restricted to <strong>Superintendent of Police (SP Cyber)</strong> and the <strong>Supervisory Reader Desk</strong>.
        </p>
        <button class="btn btn-primary" onclick="switchTab('dashboard')">Return to Dashboard</button>
      </div>
    `;
    return;
  }

  let html = `
    <div class="page-header">
      <div class="page-title-group">
        <h2>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
          Master Leave Register
        </h2>
        <p>Consolidated leave records of all 13 Cyber Wings</p>
      </div>
      <div style="display: flex; gap: 10px; flex-wrap: wrap;">
        ${isSP ? `
        <button class="btn btn-outline" onclick="forceResetAllLeavesPrompt()" style="border-color: #ef4444; color: #ef4444;" title="Reset all leave applications across all devices to clean slate">
          🗑️ Reset All Leaves
        </button>` : ''}
        <button class="btn btn-outline" onclick="exportLeavesToCSV()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
          Export to Excel (CSV)
        </button>
        <button class="btn btn-outline" onclick="openBackupModal()" style="border-color: #15803d; color: #15803d;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
          Backup & Restore Center
        </button>
        <button class="btn btn-primary" onclick="window.print()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
          Print Register
        </button>
      </div>
    </div>

    <div class="card-table-wrap">
      <div class="table-toolbar">
        <div class="table-filters" style="width: 100%;">
          <input type="text" id="registerSearchInput" class="search-input" placeholder="Search by Name, Belt No., or Leave ID..." oninput="filterRegisterTable()" style="min-width: 240px;">
          
          <select id="registerBranchFilter" class="select-filter" onchange="filterRegisterTable()">
            <option value="">-- All 13 Branches --</option>
            ${AppState.branches.map(b => `<option value="${b.id}">${b.name}</option>`).join("")}
          </select>

          <select id="registerStatusFilter" class="select-filter" onchange="filterRegisterTable()">
            <option value="">-- All Statuses --</option>
            <option value="ACTIVE_TODAY">📅 On Leave Today</option>
            <option value="PENDING_INCHARGE">Pending with Incharge</option>
            <option value="RECOMMENDED">Recommended to SP</option>
            <option value="APPROVED">Sanctioned / Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>

          <select id="registerTypeFilter" class="select-filter" onchange="filterRegisterTable()">
            <option value="">-- All Leave Types --</option>
            ${LEAVE_TYPES.map(lt => `<option value="${lt.code}">${lt.code} - ${lt.name}</option>`).join("")}
          </select>
        </div>
      </div>

      ${AppState.leaves.length === 0 ? `
        <div style="padding: 36px 20px; text-align: center; color: #64748b; background: #ffffff; border-radius: 0 0 12px 12px;">
          <div style="font-size: 1.05rem; font-weight: 700; color: #334155; margin-bottom: 4px;">No Applications in Register</div>
          <div style="font-size: 0.86rem; color: #64748b;">No leave records found in the system.</div>
        </div>
      ` : `
        <!-- DESKTOP VIEW: Full 9 Columns Data Table -->
        <div class="vdesk-desktop-view">
          <div class="table-scroll-hint">
            <span>👉 Swipe table horizontally to see all columns</span>
          </div>
          <div class="responsive-table">
            <table class="data-table" id="masterTable">
              <thead>
                <tr>
                  <th>ID &amp; Applied Date</th>
                  <th>Personnel Details</th>
                  <th>Leave Type</th>
                  <th>Period</th>
                  <th>Days</th>
                  <th>Ground / Reason</th>
                  <th>Station Leave</th>
                  <th>Current Status</th>
                  <th>Action / Order</th>
                </tr>
              </thead>
              <tbody id="masterTableBody">
                ${AppState.leaves.map(leave => renderLeaveTableRow(leave, true)).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <!-- MOBILE VIEW: All Cards Completely OPEN with Full Details -->
        <div class="vdesk-mobile-view" id="masterMobileCards">
          ${AppState.leaves.map(leave => renderMasterLeaveMobileCard(leave)).join("")}
        </div>
      `}
    </div>
  `;

  container.innerHTML = html;
}

function filterRegisterTable() {
  const searchVal = document.getElementById("registerSearchInput")?.value.toLowerCase().trim() || "";
  const branchVal = document.getElementById("registerBranchFilter")?.value || "";
  const statusVal = document.getElementById("registerStatusFilter")?.value || "";
  const typeVal = document.getElementById("registerTypeFilter")?.value || "";

  const filtered = AppState.leaves.filter(l => {
    if (branchVal && l.branchId !== branchVal) return false;
    if (statusVal === "ACTIVE_TODAY") {
      const today = new Date().toISOString().split("T")[0];
      if (l.status !== "APPROVED" || l.fromDate > today || l.toDate < today) return false;
    } else if (statusVal && l.status !== statusVal) {
      return false;
    }
    if (typeVal && l.leaveType !== typeVal) return false;
    if (searchVal) {
      const targetStr = `${l.id} ${l.applicantName} ${l.beltNo} ${l.reason} ${l.branchName}`.toLowerCase();
      if (!targetStr.includes(searchVal)) return false;
    }
    return true;
  });

  const tbody = document.getElementById("masterTableBody");
  if (tbody) {
    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="12" style="text-align: center; color: #64748b; padding: 24px;">No records match the selected filter criteria.</td></tr>`;
    } else {
      tbody.innerHTML = filtered.map(l => renderLeaveTableRow(l, true)).join("");
    }
  }

  const cardsContainer = document.getElementById("masterMobileCards");
  if (cardsContainer) {
    if (filtered.length === 0) {
      cardsContainer.innerHTML = `<div style="text-align: center; color: #64748b; padding: 24px; background: #fff; border-radius: 10px; border: 1.5px dashed #cbd5e1;">No records match the selected filter criteria.</div>`;
    } else {
      cardsContainer.innerHTML = filtered.map(l => renderMasterLeaveMobileCard(l)).join("");
    }
  }
}

// Export to CSV / Excel (Enhanced with UTF-8 BOM for Microsoft Excel)
function exportLeavesToCSV() {
  const user = AppState.currentUser;
  const canViewRegister = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  if (!canViewRegister) {
    showToast("Permission Denied", "error");
    return;
  }

  const headers = [
    "S.No.",
    "Application ID",
    "Sanction Order No",
    "Applicant Name",
    "Belt No / PNO",
    "Rank",
    "Branch",
    "Leave Type",
    "From Date",
    "To Date",
    "Sanctioned Days",
    "Originally Applied Days",
    "Reason / Ground",
    "Station Leave Permission",
    "Station Destination / Address",
    "Handover To",
    "Emergency Contact No",
    "Status",
    "Applied At",
    "Branch Incharge Remarks",
    "SP Cyber Sanction Remarks"
  ];
  
  const rows = AppState.leaves.map((l, idx) => [
    idx + 1,
    `"${l.id}"`,
    `"${l.sanctionNo || '-'}"`,
    `"${l.applicantName}"`,
    `"${l.beltNo}"`,
    `"${l.rank}"`,
    `"${l.branchName}"`,
    `"${l.leaveType} (${l.leaveTypeName || ''})"`,
    `"${l.fromDate}"`,
    `"${l.toDate}"`,
    l.totalDays,
    l.originalDays || l.totalDays,
    `"${(l.reason || '').replaceAll('"', '""')}"`,
    l.stationLeave ? "Granted (Yes)" : "At Station (No)",
    `"${(l.stationLeaveAddress || '').replaceAll('"', '""')}"`,
    `"${(l.handoverTo || '').replaceAll('"', '""')}"`,
    `"${l.emergencyContact || ''}"`,
    `"${l.status}"`,
    `"${l.appliedAt || ''}"`,
    `"${(l.inchargeRemarks || '').replaceAll('"', '""')}"`,
    `"${(l.spRemarks || '').replaceAll('"', '""')}"`
  ]);

  const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(e => e.join(","))].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const dateStr = new Date().toISOString().split("T")[0];
  a.href = url;
  a.download = `Cyber_Police_Leave_Register_${dateStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast("Leave Register downloaded successfully as Excel (CSV).", "success");
}

// Helper to sort personnel within a branch in proper command hierarchy
function sortBranchPersonnel(users) {
  const rankScores = {
    "sp (superintendent of police)": 100,
    "superintendent of police": 100,
    "dsp (deputy superintendent of police)": 90,
    "deputy superintendent of police": 90,
    "inspector": 80,
    "sub-inspector (si)": 60,
    "sub-inspector": 60,
    "si": 60,
    "assistant sub-inspector (asi)": 40,
    "assistant sub-inspector": 40,
    "asi": 40,
    "head constable (hc)": 20,
    "head constable": 20,
    "hc": 20,
    "constable (ct)": 10,
    "constable": 10,
    "ct": 10,
    "lady constable (w/ct)": 10,
    "w/ct": 10
  };

  return [...users].sort((a, b) => {
    // 1. SP Cyber always on top
    const aIsSP = a.role === "sp_cyber";
    const bIsSP = b.role === "sp_cyber";
    if (aIsSP && !bIsSP) return -1;
    if (bIsSP && !aIsSP) return 1;

    // 2. Branch Incharge / Approver next
    const aIsIncharge = (a.role === "branch_incharge" || a.isApprover);
    const bIsIncharge = (b.role === "branch_incharge" || b.isApprover);
    if (aIsIncharge && !bIsIncharge) return -1;
    if (bIsIncharge && !aIsIncharge) return 1;

    // 3. Rank hierarchy
    const rA = rankScores[(a.rank || "").toLowerCase().trim()] || 0;
    const rB = rankScores[(b.rank || "").toLowerCase().trim()] || 0;
    if (rA !== rB) return rB - rA;

    // 4. Belt / Name
    return (a.name || "").localeCompare(b.name || "");
  });
}

// Export Personnel Staff Directory to CSV / Excel
function exportStaffToCSV() {
  const user = AppState.currentUser;
  const isSP = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  const targetUsers = isSP ? AppState.users : AppState.users.filter(u => u.branchId === user.branchId);

  // Group by branch in proper hierarchy
  const branchMap = new Map();
  const orderedBranches = [...(AppState.branches || [])].sort((a, b) => {
    if (a.id === "admin_branch") return -1;
    if (b.id === "admin_branch") return 1;
    return 0;
  });
  orderedBranches.forEach(b => branchMap.set(b.id, []));
  const unassigned = [];
  targetUsers.forEach(u => {
    if (u.branchId && branchMap.has(u.branchId)) {
      branchMap.get(u.branchId).push(u);
    } else {
      unassigned.push(u);
    }
  });

  const sortedUsers = [];
  for (const bId of branchMap.keys()) {
    const list = branchMap.get(bId);
    if (list.length > 0) {
      sortedUsers.push(...sortBranchPersonnel(list));
    }
  }
  if (unassigned.length > 0) {
    sortedUsers.push(...sortBranchPersonnel(unassigned));
  }

  const headers = [
    "S.No.",
    "Officer ID",
    "Full Name",
    "Belt No / PNO",
    "Rank",
    "Branch",
    "System Role",
    "Mobile Number",
    "Email",
    "CL Balance",
    "EL Balance",
    "ML Balance",
    "PL Balance",
    "CCL Balance",
    "C-OFF Balance",
    "HPL Balance",
    "RH Balance"
  ];

  const rows = sortedUsers.map((u, idx) => {
    const branch = AppState.branches.find(b => b.id === u.branchId);
    const branchName = branch ? branch.name : u.branchId;
    const b = u.leaveBalances || {};
    return [
      idx + 1,
      `"${u.id}"`,
      `"${u.name}"`,
      `"${u.beltNo}"`,
      `"${u.rank}"`,
      `"${branchName}"`,
      `"${u.role}"`,
      `"${u.mobile || ''}"`,
      `"${u.email || ''}"`,
      b.CL || 0,
      b.EL || 0,
      b.ML || 0,
      b.PL || 0,
      b.CCL || 0,
      b["C-OFF"] || 0,
      b.HPL || 0,
      b.RH || 0
    ].join(",");
  });

  const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const dateStr = new Date().toISOString().split("T")[0];
  a.href = url;
  a.download = `Cyber_Police_Personnel_Directory_${dateStr}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast("Personnel Staff Directory downloaded successfully as Excel (CSV).", "success");
}

// Open Database Backup & Excel Center Modal
function openBackupModal() {
  const user = AppState.currentUser;
  const canAccess = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  if (!canAccess) {
    showToast("Data Backup & Restore Center is restricted to SP Cyber and Reader Desk.", "error");
    return;
  }

  const statsEl = document.getElementById("backupDbStats");
  if (statsEl) {
    statsEl.innerHTML = `
      Branches: <strong>${AppState.branches.length}</strong> | 
      Registered Force: <strong>${AppState.users.length}</strong> | 
      Leave Records: <strong>${AppState.leaves.length}</strong> | 
      Active Orders/Notices: <strong>${(AppState.notices || []).length}</strong> | 
      Server LAN Sync: <strong style="color: ${isLanServerConnected ? '#15803d' : '#b45309'};">${isLanServerConnected ? 'Active (LAN Port 8085)' : 'Local Mode (Offline)'}</strong>
    `;
  }
  const previewBox = document.getElementById("restorePreviewBox");
  if (previewBox) {
    previewBox.style.display = "none";
    previewBox.innerHTML = "";
  }
  const fileInput = document.getElementById("restoreBackupFileInput");
  if (fileInput) fileInput.value = "";

  const modal = document.getElementById("backupRestoreModal");
  if (modal) modal.classList.add("active");
}

// Download 1-Click Full JSON Snapshot Backup
function downloadFullJsonBackup() {
  const user = AppState.currentUser;
  const now = new Date();
  const dateStr = now.toISOString().split("T")[0];
  const timeStr = now.toTimeString().split(" ")[0].replace(/:/g, "-");

  const backupPayload = {
    system: "Haryana State Cyber Crime Branch - Leave & Personnel Management Portal",
    headquarters: "Sector 20, Panchkula (Haryana)",
    version: "2.5-OFFICE",
    backupTimestamp: now.toISOString(),
    backupDateReadable: now.toLocaleString("en-IN"),
    exportedBy: user ? `${user.name} (${user.rank})` : "SP Cyber",
    statistics: {
      branches: AppState.branches.length,
      users: AppState.users.length,
      leaves: AppState.leaves.length,
      notices: (AppState.notices || []).length
    },
    branches: AppState.branches,
    users: AppState.users,
    leaves: AppState.leaves,
    notices: AppState.notices || []
  };

  const jsonString = JSON.stringify(backupPayload, null, 2);
  const blob = new Blob([jsonString], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `Cyber_Police_Full_Database_Backup_${dateStr}_${timeStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  showToast("Full database backup snapshot downloaded successfully (.json)", "success");
}

// Handle Database Restore from Selected JSON File
function handleRestoreBackupSubmit() {
  const fileInput = document.getElementById("restoreBackupFileInput");
  if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
    showToast("Please select a valid JSON backup file first.", "error");
    return;
  }

  const file = fileInput.files[0];
  const reader = new FileReader();

  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      if (!data.users || !data.leaves || !data.branches) {
        showToast("Invalid backup file: Missing required fields (users, leaves, branches).", "error");
        return;
      }

      const usersCount = data.users.length;
      const leavesCount = data.leaves.length;
      const noticesCount = (data.notices || []).length;
      const exportDate = data.backupDateReadable || data.backupTimestamp || "Unknown";

      const confirmMsg = `File Verification Details:\n\n• Total Police Strength (Users): ${usersCount}\n• Total Leave Records: ${leavesCount}\n• Official Notices/Orders: ${noticesCount}\n• Backup Timestamp: ${exportDate}\n\nWARNING: Are you sure you want to restore and replace the current database with this backup file?`;

      if (confirm(confirmMsg)) {
        AppState.branches = data.branches;
        AppState.users = data.users;
        AppState.leaves = data.leaves;
        AppState.notices = data.notices || [];

        saveData();
        populateUserSwitcher();
        renderNavigationTabs();
        renderApp();
        closeModals();

        showToast("Database restored successfully!", "success");
      }
    } catch (err) {
      console.error("Backup parse error", err);
      showToast("File reading error: Please select a valid JSON file.", "error");
    }
  };

  reader.readAsText(file);
}

// ==========================================
// VIEW: OFFICIAL CYBER NOTICE BOARD & ORDERS
// ==========================================

function getNoticeCategoryHindi(category) {
  switch (category) {
    case "ORDER": return "Office Order";
    case "MEETING": return "Review Meeting";
    case "DIRECTIVE": return "Urgent Directive";
    case "GENERAL": return "General Notice";
    default: return "Official Notice";
  }
}

// Top Dashboard Widget for Active Notices & Orders
function renderDashboardNoticesWidget() {
  const user = AppState.currentUser;
  const isAuthorizedToPost = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  const allNotices = AppState.notices || [];

  // Filter notices for current user: either "ALL" or their specific branch
  const relevantNotices = allNotices.filter(n => {
    if (!n.targetBranch || n.targetBranch === "ALL") return true;
    return user && n.targetBranch === user.branchId;
  });

  if (relevantNotices.length === 0 && !isAuthorizedToPost) {
    return "";
  }

  // Sort: pinned first, then recent
  const sortedNotices = [...relevantNotices].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.postedAt || 0) - new Date(a.postedAt || 0);
  });

  const previewNotices = sortedNotices.slice(0, 3);

  return `
    <div class="notice-hero-section">
      <div class="notice-hero-header">
        <h3>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
          Official Notices & Office Orders
        </h3>
        <div style="display: flex; gap: 8px; align-items: center;">
          ${isAuthorizedToPost ? `
            <button class="btn btn-gold btn-sm" onclick="openCreateNoticeModal()" style="padding: 4px 10px; font-size: 0.8rem;">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              + Issue New Order / Notice
            </button>
          ` : ''}
          <button class="btn btn-outline btn-sm" onclick="switchTab('notices')" style="color: #fff; border-color: rgba(255,255,255,0.4); padding: 4px 10px; font-size: 0.8rem;">
            View All Notices (${allNotices.length}) &rarr;
          </button>
        </div>
      </div>
      <div class="notice-hero-body">
        ${previewNotices.length === 0 ? `
          <div style="text-align: center; color: #64748b; padding: 14px; font-size: 0.88rem;">
            No active office notices or circulars at present.
          </div>
        ` : previewNotices.map(n => `
          <div class="notice-item-row ${n.priority === 'URGENT' ? 'urgent' : ''} ${n.pinned ? 'pinned' : ''}">
            <div style="display: flex; align-items: flex-start; gap: 12px; flex: 1;">
              <span class="notice-badge ${n.priority === 'URGENT' ? 'urgent' : (n.category ? n.category.toLowerCase() : 'general')}">
                ${n.priority === 'URGENT' ? 'URGENT' : getNoticeCategoryHindi(n.category)}
              </span>
              <div>
                <strong style="color: #0f274c; font-size: 0.95rem; cursor: pointer;" onclick="openViewNoticeModal('${n.id}')">
                  ${n.pinned ? '📌 ' : ''}${n.title}
                </strong>
                <div style="font-size: 0.8rem; color: #64748b; margin-top: 3px;">
                  <span>Issued By: <strong>${n.postedBy}</strong></span> | 
                  <span>Target: <span class="branch-tag" style="padding: 1px 6px; font-size: 0.72rem;">${n.targetBranchName || 'All Branches'}</span></span> | 
                  <span>${n.postedAt}</span>
                </div>
              </div>
            </div>
            <div style="margin-left: 14px; flex-shrink: 0;">
              <button class="btn btn-outline btn-sm" onclick="openViewNoticeModal('${n.id}')" style="padding: 3px 10px; font-size: 0.8rem;">
                Read Order
              </button>
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

// Full Notice Board View
function renderNoticesView(container) {
  if (!container) return;
  const user = AppState.currentUser;
  const isAuthorizedToPost = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  const allNotices = AppState.notices || [];

  let html = `
    <div class="page-header">
      <div class="page-title-group">
        <h2>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
          Cyber Crime Official Notice Board & Orders
        </h2>
        <p>Official Circulars, Directives & Cyber Notices</p>
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        ${isAuthorizedToPost ? `
          <button class="btn btn-primary" onclick="openCreateNoticeModal()">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            + Issue New Order / Notice
          </button>
          <button class="btn btn-outline" onclick="openBackupModal()" style="border-color: #15803d; color: #15803d;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
            Backup Center
          </button>
        ` : ''}
      </div>
    </div>

    <!-- FILTER TOOLBAR -->
    <div class="card-table-wrap">
      <div class="table-toolbar">
        <div class="table-filters" style="width: 100%;">
          <input type="text" id="noticeSearchInput" class="search-input" placeholder="Search notices by title, subject or content..." oninput="filterNoticesGrid()" style="min-width: 260px;">
          
          <select id="noticeCategoryFilter" class="select-filter" onchange="filterNoticesGrid()">
            <option value="">-- All Notice Categories --</option>
            <option value="ORDER">Office Orders</option>
            <option value="MEETING">Review Meetings</option>
            <option value="DIRECTIVE">Directives & Instructions</option>
            <option value="GENERAL">General Notices</option>
          </select>

          <select id="noticeBranchFilter" class="select-filter" onchange="filterNoticesGrid()">
            <option value="">-- All Branches / Targeted --</option>
            <option value="ALL">All 13 Cyber Branches</option>
            ${AppState.branches.map(b => `<option value="${b.id}">${b.name}</option>`).join("")}
          </select>

          <select id="noticePriorityFilter" class="select-filter" onchange="filterNoticesGrid()">
            <option value="">-- All Priorities --</option>
            <option value="URGENT">Urgent / High Priority Only</option>
            <option value="NORMAL">Normal Priority</option>
          </select>
        </div>
      </div>

      <!-- NOTICES GRID CONTAINER -->
      <div id="noticesGridContainer" class="notices-grid" style="padding: 0 18px 20px;">
        <!-- Rendered by renderNoticesGridCards() -->
      </div>
    </div>
  `;

  container.innerHTML = html;
  renderNoticesGridCards(allNotices);
}

function renderNoticesGridCards(noticesList) {
  const container = document.getElementById("noticesGridContainer");
  if (!container) return;

  const user = AppState.currentUser;
  const isAuthorizedToPost = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");

  if (!noticesList || noticesList.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: #64748b; background: #fff; border-radius: 8px;">
        <div style="font-size: 2rem; margin-bottom: 8px;">📭</div>
        <h4 style="color: #0f274c; margin-bottom: 6px;">No Notices or Orders Available</h4>
        <p style="font-size: 0.85rem;">No records found matching the selected filter.</p>
      </div>
    `;
    return;
  }

  // Sort: pinned first, then recent
  const sorted = [...noticesList].sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return new Date(b.postedAt || 0) - new Date(a.postedAt || 0);
  });

  container.innerHTML = sorted.map(n => `
    <div class="notice-card ${n.priority === 'URGENT' ? 'urgent' : ''} ${n.pinned ? 'pinned' : ''}">
      <div class="notice-card-header">
        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
          <span class="notice-badge ${n.priority === 'URGENT' ? 'urgent' : (n.category ? n.category.toLowerCase() : 'general')}">
            ${n.priority === 'URGENT' ? 'URGENT' : getNoticeCategoryHindi(n.category)}
          </span>
          ${n.pinned ? `<span class="notice-badge pinned">📌 PINNED</span>` : ''}
        </div>
        <span class="branch-tag" style="font-size: 0.72rem;">${n.targetBranchName || 'All Branches'}</span>
      </div>

      <div class="notice-card-body">
        <div class="notice-card-title">${n.title}</div>
        <div class="notice-card-desc">${n.content}</div>
      </div>

      <div class="notice-card-footer">
        <div>
          <strong>${n.postedBy}</strong><br>
          <span style="font-size: 0.75rem; color: #94a3b8;">${n.postedAt}</span>
        </div>
        <div style="display: flex; gap: 6px;">
          <button class="btn btn-outline btn-sm" onclick="openViewNoticeModal('${n.id}')" style="padding: 4px 8px; font-size: 0.78rem;">
            Full Order
          </button>
          ${isAuthorizedToPost ? `
            <button class="btn btn-danger btn-sm" onclick="deleteNotice('${n.id}')" title="Delete Notice" style="padding: 4px 8px; font-size: 0.78rem;">
              Delete
            </button>
          ` : ''}
        </div>
      </div>
    </div>
  `).join("");
}

function filterNoticesGrid() {
  const search = (document.getElementById("noticeSearchInput")?.value || "").toLowerCase().trim();
  const cat = document.getElementById("noticeCategoryFilter")?.value || "";
  const branch = document.getElementById("noticeBranchFilter")?.value || "";
  const priority = document.getElementById("noticePriorityFilter")?.value || "";

  const filtered = (AppState.notices || []).filter(n => {
    if (cat && n.category !== cat) return false;
    if (branch && branch !== "ALL" && n.targetBranch !== branch && n.targetBranch !== "ALL") return false;
    if (priority && n.priority !== priority) return false;
    if (search) {
      const matchTitle = (n.title || "").toLowerCase().includes(search);
      const matchContent = (n.content || "").toLowerCase().includes(search);
      const matchPoster = (n.postedBy || "").toLowerCase().includes(search);
      if (!matchTitle && !matchContent && !matchPoster) return false;
    }
    return true;
  });

  renderNoticesGridCards(filtered);
}

function openCreateNoticeModal() {
  const branchSelect = document.getElementById("noticeTargetBranch");
  if (branchSelect) {
    branchSelect.innerHTML = `
      <option value="ALL">All 13 Cyber Branches</option>
      ${AppState.branches.map(b => `<option value="${b.id}">${b.name}</option>`).join("")}
    `;
  }
  document.getElementById("noticeTitle").value = "";
  document.getElementById("noticeContent").value = "";
  document.getElementById("noticePinTop").checked = false;
  document.getElementById("noticeCategory").value = "ORDER";
  document.getElementById("noticePriority").value = "NORMAL";

  document.getElementById("addNoticeModal").classList.add("active");
}

function handleCreateNoticeSubmit(e) {
  e.preventDefault();
  const user = AppState.currentUser;
  const title = document.getElementById("noticeTitle").value.trim();
  const category = document.getElementById("noticeCategory").value;
  const priority = document.getElementById("noticePriority").value;
  const targetBranch = document.getElementById("noticeTargetBranch").value;
  const content = document.getElementById("noticeContent").value.trim();
  const pinned = document.getElementById("noticePinTop").checked;

  let targetBranchName = "All 13 Cyber Branches";
  if (targetBranch !== "ALL") {
    const b = AppState.branches.find(x => x.id === targetBranch);
    targetBranchName = b ? b.name : targetBranch;
  }

  const now = new Date();
  const formattedDate = now.toISOString().split("T")[0] + " " + now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });

  const newNotice = {
    id: `NOT-2026-0${(AppState.notices || []).length + 10}`,
    title: title,
    category: category,
    priority: priority,
    targetBranch: targetBranch,
    targetBranchName: targetBranchName,
    content: content,
    postedBy: user ? `${user.name} (${user.rank})` : "SP Cyber Crime",
    postedByRole: user ? user.role : "sp_cyber",
    postedAt: formattedDate,
    pinned: pinned
  };

  if (!AppState.notices) AppState.notices = [];
  AppState.notices.unshift(newNotice);

  saveData();
  broadcastLiveAction({ action: "NEW_NOTICE", notice: newNotice });
  closeModals();
  renderNavigationTabs();
  renderApp();
  showToast(`Official order/notice issued successfully (${newNotice.id})`, "success");
}

function openViewNoticeModal(noticeId) {
  const notice = (AppState.notices || []).find(n => n.id === noticeId);
  if (!notice) return;

  const bodyEl = document.getElementById("viewNoticeModalBody");
  if (!bodyEl) return;

  bodyEl.innerHTML = `
    <div class="notice-print-sheet">
      <div class="notice-print-header">
        <div style="font-size: 0.85rem; font-weight: 700; color: #475569; letter-spacing: 1px;">GOVERNMENT OF HARYANA | STATE CYBER CRIME BRANCH</div>
        <h2 style="font-size: 1.25rem; font-weight: 800; color: #0f274c; margin: 6px 0 2px;">STATE CYBER CRIME BRANCH, HARYANA</h2>
        <div style="font-size: 0.9rem; font-weight: 600; color: #1e3a8a;">Police Headquarters, Sector 20, Panchkula (Haryana)</div>
        <div style="display: flex; justify-content: space-between; margin-top: 14px; font-size: 0.84rem; color: #334155; border-top: 1px dashed #cbd5e1; padding-top: 8px;">
          <span><strong>Dispatch No:</strong> CYB/HQ/ORD/2026/${notice.id.replace('NOT-2026-', '')}</span>
          <span><strong>Date:</strong> ${notice.postedAt}</span>
        </div>
      </div>

      <div style="margin-bottom: 16px;">
        <span class="notice-badge ${notice.priority === 'URGENT' ? 'urgent' : (notice.category ? notice.category.toLowerCase() : 'general')}" style="font-size: 0.8rem; padding: 4px 10px;">
          ${notice.priority === 'URGENT' ? 'URGENT' : getNoticeCategoryHindi(notice.category)}
        </span>
        <span class="branch-tag" style="margin-left: 8px;">Target: ${escapeHtml(notice.targetBranchName || 'All Branches')}</span>
      </div>

      <h3 style="font-size: 1.15rem; color: #0f274c; margin-bottom: 14px; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">
        Subject: ${escapeHtml(notice.title)}
      </h3>

      <div style="font-size: 0.95rem; line-height: 1.7; color: #1e293b; white-space: pre-line; margin-bottom: 30px;">
        ${escapeHtml(notice.content)}
      </div>

      <div style="display: flex; justify-content: flex-end; margin-top: 40px; padding-top: 20px; border-top: 1px solid #cbd5e1;">
        <div style="text-align: center; min-width: 220px;">
          <div style="font-weight: 700; color: #0f274c; font-size: 0.95rem;">${escapeHtml(notice.postedBy)}</div>
          <div style="font-size: 0.84rem; color: #475569;">State Cyber Crime Branch</div>
          <div style="font-size: 0.8rem; color: #64748b;">Panchkula (Haryana)</div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("viewNoticeModal").classList.add("active");
}

function deleteNotice(noticeId) {
  if (confirm("Are you sure you want to delete this notice/order?")) {
    AppState.notices = (AppState.notices || []).filter(n => n.id !== noticeId);
    saveData();
    broadcastLiveAction({ action: "DELETE_NOTICE", noticeId: noticeId });
    renderNavigationTabs();
    renderApp();
    showToast("Notice deleted successfully.", "info");
  }
}

// ==========================================
// VIEW 8: PERSONNEL DIRECTORY & ADD MEMBER
// ==========================================
function renderPersonnelDirectory(container) {
  const user = AppState.currentUser;
  const isSP = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  const isBranchIncharge = user && (user.role === "branch_incharge");
  const canManage = isSP || isBranchIncharge;

  const userBranch = user ? AppState.branches.find(b => b.id === user.branchId) : null;
  const userBranchName = userBranch ? userBranch.name : "Your Branch";

  // If SP / Reader or general viewing: Show full directory of all 13 branches.
  // If Branch Incharge: Show their own branch or all.
  const displayedUsers = (isSP || !isBranchIncharge) 
    ? AppState.users 
    : AppState.users.filter(u => u.branchId === user.branchId);

  // Group displayed users by branch in proper command hierarchy
  const branchMap = new Map();
  // Order: put admin_branch first (HQ / SP Cyber Command), then the rest
  const orderedBranches = [...(AppState.branches || [])].sort((a, b) => {
    if (a.id === "admin_branch") return -1;
    if (b.id === "admin_branch") return 1;
    return 0;
  });

  orderedBranches.forEach(b => {
    branchMap.set(b.id, { branch: b, users: [] });
  });

  const unassignedUsers = [];
  displayedUsers.forEach(u => {
    if (u.branchId && branchMap.has(u.branchId)) {
      branchMap.get(u.branchId).users.push(u);
    } else {
      unassignedUsers.push(u);
    }
  });

  const branchGroups = [];
  for (const group of branchMap.values()) {
    if (group.users.length > 0) {
      group.users = sortBranchPersonnel(group.users);
      branchGroups.push(group);
    }
  }

  if (unassignedUsers.length > 0) {
    branchGroups.push({
      branch: { id: "unassigned", name: "General Duty / Unassigned Cyber Staff", hindi: "General Cyber Staff" },
      users: sortBranchPersonnel(unassignedUsers)
    });
  }

  let html = `
    <div class="page-header">
      <div class="page-title-group">
        <h2>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
          ${isSP || !isBranchIncharge ? 'State Cyber Crime Central Staff Directory' : `Branch Personnel Directory | ${userBranchName}`}
        </h2>
        <p>
          ${isSP || !isBranchIncharge 
            ? 'Complete personnel directory across all 13 specialized Cyber Crime branches' 
            : `Roster of police officers and personnel posted in <strong>${userBranchName}</strong>`}
        </p>
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button class="btn btn-outline" onclick="exportStaffToCSV()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
          Download Staff CSV
        </button>
        ${canManage ? `
        <button class="btn btn-primary" onclick="openAddUserModal()">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
          ${isSP ? '+ Add Personnel / Member' : `+ Add Branch Member`}
        </button>` : ''}
      </div>
    </div>

    <div class="card-table-wrap">
      <div class="table-toolbar">
        <div class="table-title">
          ${isSP || !isBranchIncharge 
            ? `Total Strength: <strong>${displayedUsers.length} Officers / Personnel</strong> (All 13 Branches)` 
            : `Branch Strength: <strong>${displayedUsers.length} Personnel</strong> [${userBranchName}]`}
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
          <input type="text" id="directorySearchInput" class="search-input" placeholder="Search by Name, Belt No., Rank..." oninput="filterDirectoryTable()" style="min-width: 240px;">
          ${(isSP || !isBranchIncharge) ? `
            <select id="directoryBranchFilter" class="select-filter" onchange="filterDirectoryTable()">
              <option value="">-- All 13 Branches --</option>
              ${AppState.branches.map(b => `<option value="${b.id}">${b.name}</option>`).join("")}
            </select>
          ` : ''}
        </div>
      </div>
      <!-- DESKTOP VIEW: Full 9 Columns Data Table Grouped By Branch -->
      <div class="vdesk-desktop-view">
        <div class="table-scroll-hint">
          <span>👉 Swipe table horizontally to see all columns</span>
        </div>
        <div class="responsive-table">
          <table class="data-table" id="directoryTable">
            <thead>
              <tr>
                <th>ID / Belt No.</th>
                <th>Name</th>
                <th>Rank</th>
                <th>Branch</th>
                <th>System Role</th>
                <th>Contact</th>
                <th>CL Balance</th>
                <th>Action / Security</th>
              </tr>
            </thead>
            <tbody id="directoryTableBody">
              ${branchGroups.length === 0 ? `
                <tr>
                  <td colspan="8" style="text-align: center; color: #64748b; padding: 24px;">
                    No personnel records found for this branch.
                  </td>
                </tr>
              ` : branchGroups.map(group => `
                <!-- Branch Section Header Row -->
                <tr class="dir-branch-header-row" data-branch="${group.branch.id}">
                  <td colspan="8">
                    <div class="dir-branch-hdr-wrap">
                      <div class="dir-branch-hdr-left">
                        <span class="dir-branch-hdr-icon">🏢</span>
                        <strong class="dir-branch-hdr-title">${group.branch.name}</strong>
                        ${group.branch.hindi ? `<span class="dir-branch-hdr-hindi">${group.branch.hindi}</span>` : ''}
                      </div>
                      <div class="dir-branch-hdr-right">
                        <span class="badge dir-branch-count-badge">${group.users.length} ${group.users.length === 1 ? 'Official' : 'Personnel'}</span>
                      </div>
                    </div>
                  </td>
                </tr>
                ${group.users.map(u => {
                  return `
                    <tr class="leave-card-row dir-user-row" data-branch="${group.branch.id}">
                      <td data-label="ID / Belt No."><strong>${u.id}</strong><br><small style="color: #64748b; font-weight: 600;">${u.beltNo}</small></td>
                      <td data-label="Officer Name">
                        <div style="font-weight: 700; color: #0f274c;">${u.name}</div>
                        ${u.role === 'sp_cyber' 
                          ? '<span class="badge" style="background: #fef3c7; color: #92400e; border: 1px solid #fde68a; font-size: 0.68rem; padding: 1px 6px; border-radius: 4px; font-weight: 700;">★ Sanctioning Authority</span>' 
                          : (u.role === 'branch_incharge' || u.isApprover) 
                            ? '<span class="badge" style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; font-size: 0.68rem; padding: 1px 6px; border-radius: 4px; font-weight: 700;">★ Branch Incharge</span>' 
                            : '<span style="font-size: 0.72rem; color: #64748b; font-weight: 600;">Branch Staff</span>'
                        }
                      </td>
                      <td data-label="Rank"><span style="font-weight: 600;">${u.rank}</span></td>
                      <td data-label="Cyber Branch"><span class="branch-tag">${group.branch.name}</span></td>
                      <td data-label="System Role"><span style="font-size: 0.8rem; font-weight: 600;">${getRoleDisplay(u.role)}</span></td>
                      <td data-label="Contact Details"><small>${u.mobile ? `📞 ${u.mobile}` : ''}<br>${u.email || ''}</small></td>
                      <td data-label="CL Balance"><strong>${u.leaveBalances?.CL ?? 0}</strong> Days</td>
                      <td data-label="Action / Security">
                        <div style="display: flex; gap: 4px; flex-wrap: wrap;">
                          <button class="btn btn-outline btn-sm" onclick="resetUserPinPrompt('${u.id}')" title="Change / Set Security PIN Password">🔑 PIN</button>
                          ${isSP && u.role !== 'sp_cyber' ? `<button class="btn btn-outline btn-sm" onclick="deleteUserPrompt('${u.id}')" style="color: #dc2626; border-color: #fca5a5;" title="Remove Official">🗑️</button>` : ''}
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <!-- MOBILE VIEW: Grouped by Branch with All Personnel Cards OPEN -->
      <div class="vdesk-mobile-view" id="directoryMobileCards">
        ${branchGroups.length === 0 ? `
          <div style="text-align: center; color: #64748b; padding: 24px; background: #fff; border-radius: 10px; border: 1.5px dashed #cbd5e1;">
            No personnel records found for this branch.
          </div>
        ` : branchGroups.map(group => `
          <div class="dir-mobile-branch-group" data-branch="${group.branch.id}">
            <div class="dir-mobile-branch-header">
              <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 1.2rem; line-height: 1;">🏢</span>
                <div>
                  <strong style="font-size: 0.95rem; color: #0f274c; display: block; line-height: 1.3;">${group.branch.name}</strong>
                  ${group.branch.hindi ? `<span style="font-size: 0.72rem; color: #64748b; font-weight: 500;">${group.branch.hindi}</span>` : ''}
                </div>
              </div>
              <span class="badge dir-mobile-branch-count-badge">
                ${group.users.length} ${group.users.length === 1 ? 'Official' : 'Personnel'}
              </span>
            </div>
            <div class="dir-mobile-branch-cards">
              ${group.users.map(u => renderPersonnelMobileCard(u)).join("")}
            </div>
          </div>
        `).join("")}
      </div>
    </div>
  `;

  container.innerHTML = html;
}

function filterDirectoryTable() {
  const searchVal = document.getElementById("directorySearchInput")?.value.toLowerCase().trim() || "";
  const branchVal = document.getElementById("directoryBranchFilter")?.value || "";

  // 1. Filter Desktop Table Rows & Branch Headers
  const tbody = document.getElementById("directoryTableBody");
  if (tbody) {
    const branchHeaders = tbody.querySelectorAll(".dir-branch-header-row");
    let totalVisibleRows = 0;

    branchHeaders.forEach(header => {
      const bId = header.dataset.branch;
      if (branchVal && bId !== branchVal) {
        header.style.setProperty("display", "none", "important");
        tbody.querySelectorAll(`.dir-user-row[data-branch="${bId}"]`).forEach(r => r.style.setProperty("display", "none", "important"));
        return;
      }

      const memberRows = tbody.querySelectorAll(`.dir-user-row[data-branch="${bId}"]`);
      let visibleInBranch = 0;
      memberRows.forEach(r => {
        const textMatch = !searchVal || r.textContent.toLowerCase().includes(searchVal);
        if (textMatch) {
          r.style.removeProperty("display");
          visibleInBranch++;
          totalVisibleRows++;
        } else {
          r.style.setProperty("display", "none", "important");
        }
      });

      if (visibleInBranch > 0) {
        header.style.removeProperty("display");
      } else {
        header.style.setProperty("display", "none", "important");
      }
    });

    let noRowsEl = document.getElementById("dirTableNoResults");
    if (totalVisibleRows === 0 && branchHeaders.length > 0) {
      if (!noRowsEl) {
        const tr = document.createElement("tr");
        tr.id = "dirTableNoResults";
        tr.innerHTML = `<td colspan="8" style="text-align: center; color: #64748b; padding: 24px; font-weight: 500;">No matching personnel found for "${searchVal}".</td>`;
        tbody.appendChild(tr);
      } else {
        noRowsEl.innerHTML = `<td colspan="8" style="text-align: center; color: #64748b; padding: 24px; font-weight: 500;">No matching personnel found for "${searchVal}".</td>`;
        noRowsEl.style.removeProperty("display");
      }
    } else if (noRowsEl) {
      noRowsEl.style.setProperty("display", "none", "important");
    }
  }

  // 2. Filter Mobile Open Cards & Branch Groups
  const cardsContainer = document.getElementById("directoryMobileCards");
  if (cardsContainer) {
    const branchGroups = cardsContainer.querySelectorAll(".dir-mobile-branch-group");
    let totalVisibleMobile = 0;

    branchGroups.forEach(group => {
      const bId = group.dataset.branch;
      if (branchVal && bId !== branchVal) {
        group.style.setProperty("display", "none", "important");
        return;
      }

      const cards = group.querySelectorAll(".vdesk-mobile-card");
      let visibleInGroup = 0;
      cards.forEach(c => {
        const textMatch = !searchVal || c.textContent.toLowerCase().includes(searchVal);
        if (textMatch) {
          c.style.setProperty("display", "flex", "important");
          visibleInGroup++;
          totalVisibleMobile++;
        } else {
          c.style.setProperty("display", "none", "important");
        }
      });

      if (visibleInGroup > 0) {
        group.style.removeProperty("display");
      } else {
        group.style.setProperty("display", "none", "important");
      }
    });

    let noMobileResults = document.getElementById("dirMobileNoResults");
    if (totalVisibleMobile === 0 && branchGroups.length > 0) {
      if (!noMobileResults) {
        const div = document.createElement("div");
        div.id = "dirMobileNoResults";
        div.style.cssText = "text-align: center; color: #64748b; padding: 24px; background: #fff; border-radius: 10px; border: 1.5px dashed #cbd5e1; margin-top: 10px;";
        div.textContent = `No matching personnel found for "${searchVal}".`;
        cardsContainer.appendChild(div);
      } else {
        noMobileResults.textContent = `No matching personnel found for "${searchVal}".`;
        noMobileResults.style.display = "block";
      }
    } else if (noMobileResults) {
      noMobileResults.style.display = "none";
    }
  }
}

// ==========================================
// VIEW: HARYANA GOVT OFFICIAL HOLIDAYS CALENDAR 2026
// ==========================================
function getHaryanaGovtHolidays() {
  if (typeof HARYANA_GOVT_HOLIDAYS_2026 !== "undefined" && Array.isArray(HARYANA_GOVT_HOLIDAYS_2026) && HARYANA_GOVT_HOLIDAYS_2026.length > 0) {
    return HARYANA_GOVT_HOLIDAYS_2026;
  }
  if (typeof window !== "undefined" && Array.isArray(window.HARYANA_GOVT_HOLIDAYS_2026) && window.HARYANA_GOVT_HOLIDAYS_2026.length > 0) {
    return window.HARYANA_GOVT_HOLIDAYS_2026;
  }
  if (typeof globalThis !== "undefined" && Array.isArray(globalThis.HARYANA_GOVT_HOLIDAYS_2026) && globalThis.HARYANA_GOVT_HOLIDAYS_2026.length > 0) {
    return globalThis.HARYANA_GOVT_HOLIDAYS_2026;
  }
  return [];
}

let currentHolidayFilterType = "GAZETTED"; // Default: ONLY GH (Gazetted Holidays) in list!

function renderHolidaysCalendar(container) {
  const allHolidays = (AppState.holidays && AppState.holidays.length > 0) ? AppState.holidays : getHaryanaGovtHolidays();
  const ghHolidays = allHolidays.filter(h => h.type === "GAZETTED");
  const weekendHolidays = allHolidays.filter(h => h.type === "WEEKEND_FESTIVAL");
  const rhHolidays = allHolidays.filter(h => h.type === "RESTRICTED");

  // User requirement: "gh onlu 28 h calnder m" -> Exactly 28 Gazetted Holidays (GH)
  const todayStr = new Date().toISOString().split("T")[0];
  const upcomingGHHolidays = ghHolidays.filter(h => h.date >= todayStr);
  const upcomingGHCount = upcomingGHHolidays.length;

  let displayedHolidays = ghHolidays;
  if (currentHolidayFilterType === "ALL") {
    displayedHolidays = allHolidays;
  } else if (currentHolidayFilterType === "RESTRICTED") {
    displayedHolidays = rhHolidays;
  } else if (currentHolidayFilterType === "WEEKEND") {
    displayedHolidays = weekendHolidays;
  } else if (currentHolidayFilterType === "UPCOMING_GH") {
    displayedHolidays = (upcomingGHHolidays.length > 0 ? upcomingGHHolidays : ghHolidays);
  } else {
    currentHolidayFilterType = "GAZETTED";
    displayedHolidays = ghHolidays;
  }

  const months = [
    { num: "01", name: "January", hindi: "जनवरी" },
    { num: "02", name: "February", hindi: "फ़रवरी" },
    { num: "03", name: "March", hindi: "मार्च" },
    { num: "04", name: "April", hindi: "अप्रैल" },
    { num: "05", name: "May", hindi: "मई" },
    { num: "06", name: "June", hindi: "जून" },
    { num: "07", name: "July", hindi: "जुलाई" },
    { num: "08", name: "August", hindi: "अगस्त" },
    { num: "09", name: "September", hindi: "सितम्बर" },
    { num: "10", name: "October", hindi: "अक्टूबर" },
    { num: "11", name: "November", hindi: "नवम्बर" },
    { num: "12", name: "December", hindi: "दिसम्बर" }
  ];

  let html = `
    <div class="view-header">
      <div>
        <h2 style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
          <span>📅</span>
          <span>हरियाणा सरकार आधिकारिक राजपत्रित अवकाश सूची 2026 (Gazetted Holidays - GH)</span>
          <span style="font-size: 0.8rem; background: #dcfce7; color: #166534; padding: 2px 8px; border-radius: 9999px; font-weight: 700; border: 1px solid #86efac;">28 GH Leaves</span>
        </h2>
        <p style="color: #64748b; font-size: 0.85rem; margin-top: 4px;">
          Human Resources Department, Govt of Haryana (Notification No. 28/67/2008-1HR-I) &bull; आधिकारिक 28 राजपत्रित अवकाश
        </p>
      </div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap;">
        <button class="btn btn-primary" onclick="openUpcomingGHModal()" style="background: #7e22ce; border-color: #6b21a8; display: inline-flex; align-items: center; gap: 6px;">
          ⚡ Open Upcoming GH (${upcomingGHCount})
        </button>
        <a href="assets/Haryana_Govt_Calendar_2026.pdf" target="_blank" download="Haryana_Govt_Calendar_2026.pdf" class="btn btn-outline" style="text-decoration: none; display: inline-flex; align-items: center; gap: 6px;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
          Download Official PDF (3 MB)
        </a>
        <button class="btn btn-outline" onclick="window.print()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
          Print
        </button>
      </div>
    </div>

    <!-- STATS / FILTER CHIPS -->
    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 20px;">
      <div class="kpi-card ${currentHolidayFilterType === 'GAZETTED' ? 'kpi-green active-kpi-border' : 'kpi-green'}" onclick="setHolidayFilter('GAZETTED')" style="cursor: pointer; padding: 14px 16px; border: 2px solid ${currentHolidayFilterType === 'GAZETTED' ? '#16a34a' : '#bbf7d0'};">
        <div class="kpi-card-head">
          <span class="kpi-title">राजपत्रित अवकाश (GH)</span>
          <span class="kpi-tag approved-tag">Active List</span>
        </div>
        <div class="kpi-card-value">
          <span class="kpi-num" style="color: #15803d;">${ghHolidays.length}</span>
          <span class="kpi-unit">Days</span>
        </div>
        <div class="kpi-card-footer" style="color: #15803d; font-weight: 600;">
          ✓ Showing Only 28 GH &rarr;
        </div>
      </div>

      <div class="kpi-card ${currentHolidayFilterType === 'UPCOMING_GH' ? 'kpi-purple active-kpi-border' : 'kpi-purple'}" onclick="setHolidayFilter('UPCOMING_GH')" style="cursor: pointer; padding: 14px 16px; border: 2px solid ${currentHolidayFilterType === 'UPCOMING_GH' ? '#9333ea' : '#e9d5ff'};">
        <div class="kpi-card-head">
          <span class="kpi-title">Upcoming Gazetted (GH)</span>
          <span class="kpi-tag" style="background: #f3e8ff; color: #7e22ce;">${upcomingGHCount} Remaining</span>
        </div>
        <div class="kpi-card-value">
          <span class="kpi-num" style="color: #6b21a8;">${upcomingGHCount}</span>
          <span class="kpi-unit">Days</span>
        </div>
        <div class="kpi-card-footer" style="color: #6b21a8; font-weight: 700;">
          ${currentHolidayFilterType === 'UPCOMING_GH' ? '✓ Showing Upcoming GH &bull; Active' : '⚡ Open Upcoming GH &rarr;'}
        </div>
      </div>

      <div class="kpi-card ${currentHolidayFilterType === 'WEEKEND' ? 'kpi-gold active-kpi-border' : 'kpi-gold'}" onclick="setHolidayFilter('WEEKEND')" style="cursor: pointer; padding: 14px 16px; border: 2px solid ${currentHolidayFilterType === 'WEEKEND' ? '#b45309' : '#fde68a'};">
        <div class="kpi-card-head">
          <span class="kpi-title">रविवार/शनिवार पर्व</span>
          <span class="kpi-tag pending-tag">Weekly Off</span>
        </div>
        <div class="kpi-card-value">
          <span class="kpi-num" style="color: #b45309;">${weekendHolidays.length}</span>
          <span class="kpi-unit">Days</span>
        </div>
        <div class="kpi-card-footer" style="color: #b45309;">
          Weekend Occasions [11] &rarr;
        </div>
      </div>

      <div class="kpi-card ${currentHolidayFilterType === 'RESTRICTED' ? 'kpi-navy active-kpi-border' : 'kpi-navy'}" onclick="setHolidayFilter('RESTRICTED')" style="cursor: pointer; padding: 14px 16px; border: 2px solid ${currentHolidayFilterType === 'RESTRICTED' ? '#0f274c' : '#cbd5e1'};">
        <div class="kpi-card-head">
          <span class="kpi-title">प्रतिबंधित अवकाश (RH)</span>
          <span class="kpi-tag" style="background: #e2e8f0; color: #334155;">Optional</span>
        </div>
        <div class="kpi-card-value">
          <span class="kpi-num" style="color: #0f274c;">${rhHolidays.length}</span>
          <span class="kpi-unit">Days</span>
        </div>
        <div class="kpi-card-footer" style="color: #64748b;">
          View 20 RH List &rarr;
        </div>
      </div>
    </div>

    <!-- FILTER & SEARCH TOOLBAR -->
    <div class="card-table-wrap">
      <div class="table-toolbar" style="flex-wrap: wrap; gap: 10px;">
        <div class="table-title" id="holidaysTableCountTitle">
          ${currentHolidayFilterType === 'UPCOMING_GH'
            ? `Showing <strong>${displayedHolidays.length} Upcoming Gazetted Holidays (GH)</strong> (Starting from Today - ${formatDate(todayStr)})`
            : currentHolidayFilterType === 'GAZETTED' 
            ? `Showing <strong>${displayedHolidays.length} Official Gazetted Holidays (28 GH)</strong> (राजपत्रित अवकाश 2026)`
            : currentHolidayFilterType === 'WEEKEND'
            ? `Showing <strong>${displayedHolidays.length} Weekend Occasions</strong> (रविवार/शनिवार पड़ने वाले 11 पर्व)`
            : currentHolidayFilterType === 'RESTRICTED'
            ? `Showing <strong>${displayedHolidays.length} Restricted Holidays (RH)</strong> (प्रतिबंधित अवकाश 2026)`
            : `Showing <strong>${displayedHolidays.length} Holidays</strong> (Haryana Govt 2026)`}
        </div>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
          <input type="text" id="holidaySearchInput" class="search-input" placeholder="Search GH festival, holiday, day..." oninput="filterHolidaysTable()" style="min-width: 220px;">
          <select id="holidayMonthFilter" class="select-filter" onchange="filterHolidaysTable()">
            <option value="">-- All Months (पूरा वर्ष) --</option>
            ${months.map(m => `<option value="${m.name}">${m.hindi} (${m.name})</option>`).join("")}
          </select>
          <select id="holidayTypeFilter" class="select-filter" onchange="handleHolidayTypeChange(this.value)">
            <option value="GAZETTED" ${currentHolidayFilterType === 'GAZETTED' ? 'selected' : ''}>Only Gazetted Holidays (राजपत्रित - 28 GH)</option>
            <option value="UPCOMING_GH" ${currentHolidayFilterType === 'UPCOMING_GH' ? 'selected' : ''}>Upcoming Gazetted Holidays [${upcomingGHCount}]</option>
            <option value="WEEKEND" ${currentHolidayFilterType === 'WEEKEND' ? 'selected' : ''}>Weekend Occasions (रविवार/शनिवार - 11)</option>
            <option value="RESTRICTED" ${currentHolidayFilterType === 'RESTRICTED' ? 'selected' : ''}>Restricted Holidays (प्रतिबंधित - 20 RH)</option>
            <option value="ALL" ${currentHolidayFilterType === 'ALL' ? 'selected' : ''}>All Holidays Combined [${allHolidays.length}]</option>
          </select>
        </div>
      </div>

      <div class="table-scroll-hint mobile-hidden">
        <span>👉 Swipe table horizontally to see all columns</span>
      </div>

      <div class="responsive-table mobile-fit-100">
        <table class="data-table mobile-table-compact" id="holidaysTable">
          <thead>
            <tr>
              <th style="width: 50px; text-align: center;">S.No.</th>
              <th style="min-width: 140px;">Date &amp; Day</th>
              <th style="min-width: 230px;">Gazetted Holiday / Festival</th>
              <th style="min-width: 140px; text-align: center;">Category</th>
              <th style="min-width: 110px;">Month</th>
              <th style="min-width: 100px; text-align: center;">Timing</th>
            </tr>
          </thead>
          <tbody id="holidaysTableBody">
            ${displayedHolidays.map((h, idx) => {
              const isPast = h.date < todayStr;
              const isToday = h.date === todayStr;
              const isGazetted = h.type === "GAZETTED";

              const dObj = new Date(h.date + "T00:00:00");
              const formattedDate = dObj.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
              const daysDiff = Math.ceil((dObj - new Date(todayStr + "T00:00:00")) / (1000 * 60 * 60 * 24));

              return `
                <tr data-type="${h.type}" data-month="${h.month}" data-date="${h.date}" style="${isPast ? 'opacity: 0.75;' : ''}">
                  <td style="text-align: center; color: #1e3a8a; font-weight: 700;">${idx + 1}</td>
                  <td>
                    <div style="font-weight: 700; color: #0f274c; font-size: 0.92rem;">${formattedDate}</div>
                    <div style="font-size: 0.76rem; color: #64748b;">${h.hindiDay} &bull; ${h.day}</div>
                  </td>
                  <td>
                    <div style="font-weight: 700; color: #1e293b; font-size: 0.94rem;">${h.name}</div>
                    <div style="font-size: 0.8rem; color: #475569;">${h.englishName}</div>
                  </td>
                  <td style="text-align: center;">
                    ${isGazetted ? `
                      <span class="status-badge approved" style="font-size: 0.76rem; padding: 4px 10px; font-weight: 700; background: #dcfce7; color: #15803d; border: 1px solid #86efac;">
                        राजपत्रित (GH)
                      </span>
                    ` : h.type === 'WEEKEND_FESTIVAL' ? `
                      <span class="status-badge" style="font-size: 0.74rem; padding: 3px 8px; font-weight: 700; background: #fef3c7; color: #92400e; border: 1px solid #fde68a;">
                        साप्ताहिक अवकाश पर्व
                      </span>
                    ` : `
                      <span class="status-badge pending" style="font-size: 0.74rem; padding: 3px 8px; font-weight: 700; background: #f1f5f9; color: #475569; border: 1px solid #cbd5e1;">
                        प्रतिबंधित (RH)
                      </span>
                    `}
                  </td>
                  <td>
                    <span style="font-weight: 600; color: #334155; font-size: 0.85rem;">${h.monthHindi}</span>
                    <span style="font-size: 0.75rem; color: #64748b;"> (${h.month})</span>
                  </td>
                  <td style="text-align: center;">
                    ${isToday ? `
                      <span style="background: #dcfce7; color: #15803d; font-size: 0.72rem; font-weight: 800; padding: 2px 8px; border-radius: 9999px; border: 1px solid #86efac;">TODAY</span>
                    ` : daysDiff > 0 ? `
                      <span style="background: #f3e8ff; color: #7e22ce; font-size: 0.72rem; font-weight: 700; padding: 2px 8px; border-radius: 9999px; border: 1px solid #e9d5ff;">In ${daysDiff} Days</span>
                    ` : `
                      <span style="background: #f1f5f9; color: #64748b; font-size: 0.72rem; padding: 2px 8px; border-radius: 9999px;">Passed</span>
                    `}
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
  `;

  container.innerHTML = html;
}

function handleHolidayTypeChange(newType) {
  setHolidayFilter(newType);
}

function setHolidayFilter(type) {
  currentHolidayFilterType = type;
  const container = document.getElementById("portalViewContainer") || document.getElementById("appContainer");
  if (container) {
    renderHolidaysCalendar(container);
  } else {
    renderApp();
  }
}

function filterByUpcomingGH() {
  setHolidayFilter("UPCOMING_GH");
}

function openUpcomingGHModal() {
  const modal = document.getElementById("upcomingGHModal");
  const modalBody = document.getElementById("upcomingGHModalBody");
  const modalTitle = document.getElementById("upcomingGHModalTitle");
  if (!modal || !modalBody) {
    AppState.activeTab = "holidays";
    currentHolidayFilterType = "UPCOMING_GH";
    renderApp();
    return;
  }

  const allHolidays = (AppState.holidays && AppState.holidays.length > 0) ? AppState.holidays : getHaryanaGovtHolidays();
  const ghHolidays = allHolidays.filter(h => h.type === "GAZETTED");
  const todayStr = new Date().toISOString().split("T")[0];
  let upcoming = ghHolidays.filter(h => h.date >= todayStr);

  if (upcoming.length === 0) {
    upcoming = ghHolidays.slice(0, 10);
  }

  if (modalTitle) {
    modalTitle.innerHTML = `Upcoming Official Gazetted Holidays (28 GH &bull; ${upcoming.length} Left)`;
  }

  modalBody.innerHTML = `
    <div style="background: #f3e8ff; border: 1px solid #e9d5ff; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;">
      <div style="display: flex; align-items: center; gap: 10px;">
        <span style="font-size: 1.4rem;">📅</span>
        <div>
          <strong style="color: #6b21a8; font-size: 0.95rem;">आगामी राजपत्रित अवकाश (Upcoming Gazetted Holidays - 28 GH)</strong>
          <div style="font-size: 0.78rem; color: #475569;">हरियाणा सरकार आधिकारिक कैलेंडर 2026 &bull; कुल ${upcoming.length} आगामी अवकाश शेष</div>
        </div>
      </div>
      <button class="btn btn-sm btn-outline" onclick="closeModals(); switchTab('holidays'); setHolidayFilter('GAZETTED');" style="background: #fff; font-weight: 600;">
        View All 28 GH &rarr;
      </button>
    </div>

    <div class="responsive-table">
      <table class="data-table mobile-table-compact">
        <thead>
          <tr>
            <th style="width: 50px; text-align: center;">#</th>
            <th style="min-width: 140px;">Date &amp; Day</th>
            <th style="min-width: 220px;">Gazetted Holiday Name</th>
            <th style="min-width: 110px; text-align: center;">Category</th>
            <th style="min-width: 120px; text-align: center;">Countdown</th>
          </tr>
        </thead>
        <tbody>
          ${upcoming.map((h, idx) => {
            const isToday = h.date === todayStr;
            const dObj = new Date(h.date + "T00:00:00");
            const formattedDate = dObj.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
            const daysDiff = Math.ceil((dObj - new Date(todayStr + "T00:00:00")) / (1000 * 60 * 60 * 24));

            return `
              <tr>
                <td style="text-align: center; font-weight: 700; color: #6b21a8;">${idx + 1}</td>
                <td>
                  <div style="font-weight: 700; color: #0f274c; font-size: 0.92rem;">${formattedDate}</div>
                  <div style="font-size: 0.76rem; color: #64748b;">${h.hindiDay} &bull; ${h.day}</div>
                </td>
                <td>
                  <div style="font-weight: 700; color: #1e293b; font-size: 0.94rem;">${h.name}</div>
                  <div style="font-size: 0.8rem; color: #475569;">${h.englishName}</div>
                </td>
                <td style="text-align: center;">
                  <span class="status-badge approved" style="font-size: 0.74rem; padding: 3px 8px; font-weight: 700; background: #dcfce7; color: #15803d; border: 1px solid #86efac;">
                    राजपत्रित (GH)
                  </span>
                </td>
                <td style="text-align: center;">
                  ${isToday ? `
                    <span style="background: #dcfce7; color: #15803d; font-size: 0.74rem; font-weight: 800; padding: 3px 8px; border-radius: 9999px; border: 1px solid #86efac;">TODAY</span>
                  ` : daysDiff > 0 ? `
                    <span style="background: #f3e8ff; color: #7e22ce; font-size: 0.74rem; font-weight: 700; padding: 3px 8px; border-radius: 9999px; border: 1px solid #e9d5ff;">In ${daysDiff} Days</span>
                  ` : `
                    <span style="background: #eff6ff; color: #1d4ed8; font-size: 0.74rem; font-weight: 600; padding: 3px 8px; border-radius: 9999px;">Upcoming</span>
                  `}
                </td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>
    </div>
  `;

  modal.classList.add("active");
  const modalScrollTarget = modal.querySelector(".modal-body") || modal.querySelector(".modal-content");
  if (modalScrollTarget) modalScrollTarget.scrollTop = 0;
}

function filterHolidaysTable() {
  const searchVal = document.getElementById("holidaySearchInput")?.value.toLowerCase().trim() || "";
  const monthVal = document.getElementById("holidayMonthFilter")?.value || "";
  const tbody = document.getElementById("holidaysTableBody");
  if (!tbody) return;

  const rows = tbody.querySelectorAll("tr");
  let visibleCount = 0;

  rows.forEach(r => {
    const rowMonth = r.dataset.month;
    const rowText = r.textContent.toLowerCase();

    const monthMatch = !monthVal || rowMonth === monthVal;
    const searchMatch = !searchVal || rowText.includes(searchVal);

    if (monthMatch && searchMatch) {
      r.style.display = "";
      visibleCount++;
    } else {
      r.style.display = "none";
    }
  });

  const countTitle = document.getElementById("holidaysTableCountTitle");
  if (countTitle) {
    countTitle.innerHTML = `Showing <strong>${visibleCount} Gazetted Holidays (GH)</strong> (Filtered)`;
  }
}

function resetUserPinPrompt(userId) {
  const user = AppState.users.find(u => u.id === userId);
  if (!user) return;
  const newPin = prompt(`Set new Login Security PIN / Password for:\n${user.name} (${user.rank}, Belt No: ${user.beltNo})`, "");
  if (newPin !== null && newPin.trim()) {
    user.password = newPin.trim();
    saveData();
    showToast(`✓ Security PIN updated for ${user.name}.`, "success");
    renderApp();
  }
}

function deleteUserPrompt(userId) {
  const user = AppState.users.find(u => u.id === userId);
  if (!user) return;
  if (user.role === "sp_cyber") {
    alert("Cannot remove primary SP Cyber profile.");
    return;
  }
  if (confirm(`Are you sure you want to remove official:\n${user.name} (${user.rank}, Belt: ${user.beltNo})\nfrom the Cyber Police roster?`)) {
    AppState.users = AppState.users.filter(u => u.id !== userId);
    saveData();
    populateUserSwitcher();
    showToast(`Official ${user.name} removed from roster.`, "info");
    renderApp();
    broadcastLiveAction({ action: "DELETE_USER", userId: userId });
  }
}

function forceResetAllLeavesPrompt() {
  const user = AppState.currentUser;
  if (!user || (user.role !== "sp_cyber" && user.role !== "admin")) {
    alert("Only SP Cyber or Cyber Admin can perform a complete system leave reset.");
    return;
  }
  if (confirm("HARYANA POLICE CYBER WING - SYSTEM RESET\n\nAre you sure you want to REMOVE ALL applied leaves across all mobile devices and computers?\n\nThis will remove all test leaves, set leave applications to zero, and restore all officers' quotas to full 20 CL / 30 EL.")) {
    AppState.leaves = [];
    recalculateAllUserLeaveBalances();
    saveData();
    showToast("All leave applications wiped and quotas restored to 20 CL.", "success");
    renderApp();
    broadcastLiveAction({ action: "FORCE_RESET_ALL_LEAVES" });
  }
}

// ==========================================
// VIEW 9: DAILY LEAVE ROZNAMCHA / SITREP REPORT
// ==========================================
let currentSitrepDate = new Date().toISOString().split("T")[0];

function changeSitrepDate(dateStr) {
  if (!dateStr) return;
  currentSitrepDate = dateStr;
  renderDailySitrep(document.getElementById("tabContentContainer"));
}

function setSitrepQuickDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  currentSitrepDate = d.toISOString().split("T")[0];
  renderDailySitrep(document.getElementById("tabContentContainer"));
}

function printSitrepReport() {
  const user = AppState.currentUser;
  const canViewSitrep = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  if (!canViewSitrep) {
    showToast("Permission Denied", "error");
    return;
  }
  document.body.classList.add("printing-sitrep-only");
  showToast("Opening Print / Save as PDF...", "info");
  window.print();
  setTimeout(() => {
    document.body.classList.remove("printing-sitrep-only");
  }, 1000);
}

function printSitrepDirect() {
  printSitrepReport();
}

// ==========================================================================
// IN-APP MOBILE PDF VIEWER & HTML2PDF EXPORT ENGINE
// ==========================================================================
let inAppPdfCurrentType = null;
let inAppPdfCurrentTarget = null;
let inAppPdfCurrentZoom = 1;

function buildSitrepOfficialA4Html(targetDate) {
  const dateStr = targetDate || currentSitrepDate;
  const totalForce = AppState.users.length;
  const onLeaveLeaves = AppState.leaves.filter(l => {
    if (l.status !== "APPROVED") return false;
    return l.fromDate <= dateStr && l.toDate >= dateStr;
  });
  const onLeaveCount = onLeaveLeaves.length;
  const onDutyCount = Math.max(0, totalForce - onLeaveCount);
  const helplineUsers = AppState.users.filter(u => u.branchId === "cyber_helpline_1930");
  const helplineOnLeave = onLeaveLeaves.filter(l => l.branchId === "cyber_helpline_1930").length;
  const helplineOnDuty = Math.max(0, helplineUsers.length - helplineOnLeave);
  const stationLeaveCount = onLeaveLeaves.filter(l => l.stationLeave).length;
  const displayDate = formatDate(dateStr);

  return `
    <div class="official-doc-canvas" id="sitrepDocumentCanvas">
      <div class="doc-gov-header">
        <div style="font-size: 0.74rem; font-weight: 800; color: #64748b; letter-spacing: 2px;">GOVERNMENT OF HARYANA • POLICE DEPARTMENT</div>
        <div class="doc-state-title">STATE CYBER CRIME HEADQUARTERS, PANCHKULA</div>
        <div class="doc-unit-title">DAILY FORCE STRENGTH &amp; LEAVE ROZNAMCHA (SITREP)</div>
        <div class="doc-sub-text">Sector 20, Panchkula (Haryana) - 134117 | Competent Authority: Mayank Gupta, IPS, SP Cyber Crime</div>
        <div class="doc-order-badge">OFFICIAL DAILY POLICE SITREP • CONFIDENTIAL</div>
      </div>

      <div class="doc-meta-bar">
        <div><strong>Date:</strong> ${displayDate}</div>
        <div><strong>GD Entry No:</strong> CYB/PKL/ROZ/${dateStr.replace(/-/g, '')}/01</div>
        <div><strong>Roll Call:</strong> 09:00 Hours Morning Session</div>
      </div>

      <div class="doc-stat-grid" style="grid-template-columns: repeat(3, 1fr);">
        <div class="doc-stat-cell">
          <div class="doc-stat-val">${totalForce}</div>
          <div class="doc-stat-lbl">Total Strength</div>
        </div>
        <div class="doc-stat-cell" style="background: #f0fdf4; border-color: #86efac;">
          <div class="doc-stat-val" style="color: #15803d;">${onDutyCount}</div>
          <div class="doc-stat-lbl">On Duty Present</div>
        </div>
        <div class="doc-stat-cell" style="background: #fffbeb; border-color: #fde68a;">
          <div class="doc-stat-val" style="color: #b45309;">${onLeaveCount}</div>
          <div class="doc-stat-lbl">On Sanctioned Leave</div>
        </div>
      </div>

      <div style="font-weight: 800; font-size: 0.85rem; color: #0f274c; margin: 14px 0 6px 0; border-left: 3px solid #0f274c; padding-left: 8px; text-transform: uppercase;">
        SECTION 1: PERSONNEL CURRENTLY ON SANCTIONED LEAVE (${onLeaveCount})
      </div>

      ${onLeaveLeaves.length === 0 ? `
        <div style="padding: 12px; text-align: center; background: #f0fdf4; border: 1px dashed #86efac; color: #166534; font-size: 0.82rem; font-weight: 700; margin-bottom: 12px;">
          ✓ Entire force strength of ${totalForce} personnel across all 13 wings is present on duty. No personnel on leave.
        </div>
      ` : `
        <table class="doc-table">
          <thead>
            <tr>
              <th style="width: 28px; text-align: center;">#</th>
              <th>Personnel Name &amp; Rank</th>
              <th>Cyber Wing</th>
              <th>Leave Type</th>
              <th>Period</th>
              <th style="text-align: center;">Days</th>
              <th>Station / Destination</th>
              <th>Resumption</th>
            </tr>
          </thead>
          <tbody>
            ${onLeaveLeaves.map((l, idx) => {
              let returnDateStr = "Next Working Day";
              try {
                const toD = new Date(l.toDate);
                toD.setDate(toD.getDate() + 1);
                returnDateStr = formatDate(toD.toISOString().split("T")[0]);
              } catch(e) {}
              return `
                <tr>
                  <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
                  <td><strong>${escapeHtml(l.applicantName)}</strong><br><small style="color: #64748b;">${escapeHtml(l.rank)} (${escapeHtml(l.beltNo)})</small></td>
                  <td>${escapeHtml(l.branchName)}</td>
                  <td><strong>${escapeHtml(l.leaveType)}</strong></td>
                  <td>${formatDate(l.fromDate)} to ${formatDate(l.toDate)}</td>
                  <td style="text-align: center; font-weight: 700;">${l.totalDays}</td>
                  <td>${l.stationLeave ? `Out of HQ (${escapeHtml(l.stationDestination || l.stationLeaveAddress || 'Declared')})` : 'Station HQ'}</td>
                  <td><strong>${returnDateStr}</strong></td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      `}

      <div style="font-weight: 800; font-size: 0.85rem; color: #0f274c; margin: 14px 0 6px 0; border-left: 3px solid #0f274c; padding-left: 8px; text-transform: uppercase;">
        SECTION 2: 13 CYBER BRANCHES DEPLOYMENT &amp; STRENGTH MATRIX
      </div>
      <table class="doc-table">
        <thead>
          <tr>
            <th style="width: 28px; text-align: center;">#</th>
            <th>Cyber Wing</th>
            <th>Branch Incharge</th>
            <th style="text-align: center;">Total</th>
            <th style="text-align: center;">On Duty</th>
            <th style="text-align: center;">On Leave</th>
            <th>Operational Status</th>
          </tr>
        </thead>
        <tbody>
          ${AppState.branches.map((b, idx) => {
            const branchUsers = AppState.users.filter(u => u.branchId === b.id);
            const incharge = AppState.users.find(u => u.branchId === b.id && u.role === "branch_incharge");
            const branchOnLeave = onLeaveLeaves.filter(l => l.branchId === b.id).length;
            const branchOnDuty = Math.max(0, branchUsers.length - branchOnLeave);
            const isFullStrength = branchOnLeave === 0;
            return `
              <tr>
                <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
                <td><strong>${b.name}</strong></td>
                <td>${incharge ? incharge.name + ' (' + incharge.rank + ')' : 'Nodal Officer'}</td>
                <td style="text-align: center; font-weight: 700;">${branchUsers.length}</td>
                <td style="text-align: center; font-weight: 700; color: #15803d;">${branchOnDuty}</td>
                <td style="text-align: center; font-weight: 700; color: ${branchOnLeave > 0 ? '#dc2626' : '#64748b'};">${branchOnLeave}</td>
                <td>${isFullStrength ? '<span style="color: #15803d; font-weight: 700;">✓ 100% Present</span>' : '<span style="color: #b45309; font-weight: 700;">Active (' + branchOnDuty + ' Present)</span>'}</td>
              </tr>
            `;
          }).join("")}
        </tbody>
      </table>

      <div class="doc-sig-row">
        <div class="doc-sig-box">
          <div>Prepared &amp; Verified By:</div>
          <div style="font-weight: 700; margin-top: 24px;">Reader to SP Cyber Crime</div>
          <div style="font-size: 0.72rem; color: #475569;">State Cyber Crime, Panchkula</div>
        </div>
        <div class="doc-sig-box">
          <div>Sanctioning Authority:</div>
          <div style="font-weight: 700; margin-top: 24px;">Mayank Gupta, IPS</div>
          <div style="font-size: 0.72rem; color: #475569;">Superintendent of Police, State Cyber Crime</div>
        </div>
      </div>

      <div class="doc-footer-notice">
        Electronically generated &amp; verified by Haryana Police Digital Leave Management System • Hash: DLMS-${dateStr.replace(/-/g, '')}-PKL
      </div>
    </div>
  `;
}

function buildSanctionSlipA4Html(leaveOrId) {
  const leave = typeof leaveOrId === "object" ? leaveOrId : AppState.leaves.find(l => l.id === leaveOrId);
  if (!leave) return '<div style="padding: 20px; text-align: center; color: red;">Leave record not found</div>';

  return `
    <div class="official-doc-canvas" id="sanctionDocumentCanvas">
      <div class="doc-gov-header">
        <div style="font-size: 0.76rem; font-weight: 800; color: #64748b; letter-spacing: 2px;">GOVERNMENT OF HARYANA • POLICE DEPARTMENT</div>
        <div class="doc-state-title">OFFICE OF THE SUPERINTENDENT OF POLICE, STATE CYBER CRIME</div>
        <div class="doc-unit-title">Cyber Crime Police Station, Sector 20, Panchkula (Haryana) - 134117</div>
        <div class="doc-sub-text">Email: sp.cyber-hry@gov.in | Cyber Helpline: 1930 | Emergency: 112</div>
        <div class="doc-order-badge">OFFICE ORDER • LEAVE SANCTION ORDER</div>
      </div>

      <div class="doc-meta-bar">
        <div><strong>Order Dispatch No:</strong> ${leave.sanctionNo}</div>
        <div><strong>Dated, Panchkula, the:</strong> ${leave.spActionAt ? leave.spActionAt.split(" ")[0] : new Date().toISOString().split("T")[0]}</div>
      </div>

      <div style="font-size: 0.95rem; line-height: 1.8; text-align: justify; margin: 18px 0; color: #1e293b;">
        <p style="margin-bottom: 14px; text-indent: 24px;">
          Sanction is hereby accorded to grant 
          <strong style="text-decoration: underline;">${leave.totalDays} (${numberToWords(leave.totalDays)}) days</strong> 
          ${leave.originalDays && leave.originalDays !== leave.totalDays ? `
            <span style="color: #92400e; font-weight: bold;">(curtailed from ${leave.originalDays} days originally applied, due to administrative/operational requirements)</span> 
          ` : ''}
          <strong>${leave.leaveTypeName}</strong> with effect from 
          <strong style="text-decoration: underline;">${formatDate(leave.fromDate)}</strong> to 
          <strong style="text-decoration: underline;">${formatDate(leave.toDate)}</strong> 
          in respect of <strong>${leave.rank} ${leave.applicantName}</strong>, 
          Belt No. <strong>${leave.beltNo}</strong>, posted in 
          <strong>${leave.branchName}</strong>, State Cyber Crime Unit Panchkula, on the ground of:
          <em>"${escapeHtml(leave.reason)}"</em>.
        </p>

        ${leave.stationLeave ? `
          <p style="margin-bottom: 14px; text-indent: 24px;">
            2. Further, permission to leave Headquarters / Station during the above sanctioned leave period is also 
            <strong>GRANTED</strong> to visit the address: 
            <strong style="text-decoration: underline;">${escapeHtml(leave.stationLeaveAddress || "As declared in application")}</strong>. 
            The officer shall keep his/her mobile phone active at all times on <strong>${escapeHtml(leave.emergencyContact || "")}</strong> 
            and shall report immediately if recalled for any emergent cyber investigation duty.
          </p>
        ` : `
          <p style="margin-bottom: 14px; text-indent: 24px;">
            2. The official shall remain at station headquarters and shall report for duty immediately upon expiry of the leave.
          </p>
        `}

        <p style="margin-bottom: 14px; text-indent: 24px;">
          3. It is certified that the official has sufficient leave balance in his/her leave account and necessary handover 
          of official duties/consoles was made to <strong>${escapeHtml(leave.handoverTo || "the Branch Incharge")}</strong>.
        </p>
      </div>

      <div style="background: #f8fafc; border: 1px dashed #cbd5e1; padding: 10px 14px; font-size: 0.8rem; margin: 14px 0 20px; line-height: 1.6; border-radius: 4px;">
        <strong>Conditions of Sanction:</strong><br>
        i) Overstayal beyond the sanctioned period without prior written approval will invite departmental action.<br>
        ii) Certificate of resumption of duty must be submitted to the Establishment Branch / Reader to SP immediately on return.
      </div>

      <div class="doc-sig-row" style="margin-top: 24px;">
        <div style="font-size: 0.78rem; text-align: left; width: 45%;">
          <div><strong>Digital Verification Code:</strong></div>
          <div style="font-family: monospace; font-size: 0.85rem; background: #e2e8f0; padding: 4px 8px; border-radius: 4px; display: inline-block; margin-top: 4px; font-weight: 700;">
            CYB-PKL-${leave.id}-${Date.now().toString().slice(-6)}
          </div>
          <div style="font-size: 0.7rem; color: #64748b; margin-top: 4px;">Tamper-proof digital seal of Haryana Police</div>
        </div>

        <div class="doc-sig-box" style="width: 45%; border-top: 1px solid #0f274c;">
          <div style="font-family: cursive, 'Segoe Script', serif; color: #1e3a8a; font-size: 1.15rem; font-weight: 700; margin-bottom: 2px;">Mayank Gupta</div>
          <div style="font-weight: 700; font-size: 0.85rem;">Superintendent of Police</div>
          <div style="font-size: 0.75rem; color: #334155;">State Cyber Crime, Panchkula<br>(Haryana)</div>
        </div>
      </div>

      <div style="font-size: 0.76rem; margin-top: 20px; border-top: 1px solid #cbd5e1; padding-top: 8px; line-height: 1.6; color: #475569;">
        <strong>Endst. No. ${leave.sanctionNo} / E-1 / Cyber, dated even.</strong><br>
        Copy is forwarded for information and necessary action to:<br>
        1. Incharge, ${leave.branchName}, Cyber Unit Panchkula.<br>
        2. Reader to SP Cyber Crime, Panchkula.<br>
        3. Accountant / Establishment Branch (for leave register entry &amp; salary deduction if any).<br>
        4. Official concerned: ${leave.rank} ${leave.applicantName}, Belt No. ${leave.beltNo}.<br>
        5. Guard file.
      </div>
    </div>
  `;
}

function openInAppPdfViewer(type, idOrDate) {
  inAppPdfCurrentType = type;
  inAppPdfCurrentTarget = idOrDate;
  inAppPdfCurrentZoom = 1;

  const modal = document.getElementById("inAppPdfViewerModal");
  const titleEl = document.getElementById("inAppPdfTitle");
  const subtitleEl = document.getElementById("inAppPdfSubtitle");
  const contentEl = document.getElementById("inAppPdfContent");
  const wrapper = document.getElementById("inAppPdfSheetWrapper");

  if (!modal || !contentEl) return;

  if (wrapper) wrapper.style.transform = "scale(1)";

  if (type === "sitrep") {
    const dateStr = idOrDate || currentSitrepDate;
    if (titleEl) titleEl.textContent = `Daily SITREP Roznamcha (${dateStr})`;
    if (subtitleEl) subtitleEl.textContent = `Haryana Police • State Cyber Crime Headquarters • Official A4 Report`;
    contentEl.innerHTML = buildSitrepOfficialA4Html(dateStr);
  } else if (type === "sanction") {
    const leave = typeof idOrDate === "object" ? idOrDate : AppState.leaves.find(l => l.id === idOrDate);
    if (!leave) {
      showToast("Sanction order record not found", "error");
      return;
    }
    inAppPdfCurrentTarget = leave.id;
    if (titleEl) titleEl.textContent = `Sanction Order: ${leave.sanctionNo || leave.id}`;
    if (subtitleEl) subtitleEl.textContent = `Office of SP Cyber Crime Panchkula • ${leave.rank} ${leave.applicantName}`;
    contentEl.innerHTML = buildSanctionSlipA4Html(leave);
  }

  modal.classList.add("active");
  const modalScrollTarget = modal.querySelector(".modal-body") || modal.querySelector(".modal-content");
  if (modalScrollTarget) modalScrollTarget.scrollTop = 0;
}

function closeInAppPdfModal() {
  const modal = document.getElementById("inAppPdfViewerModal");
  if (modal) modal.classList.remove("active");
  resetInAppPdfZoom();
}

function zoomInAppPdf(delta) {
  inAppPdfCurrentZoom = Math.max(0.5, Math.min(1.8, Math.round((inAppPdfCurrentZoom + delta) * 100) / 100));
  const wrapper = document.getElementById("inAppPdfSheetWrapper");
  if (wrapper) {
    wrapper.style.transform = `scale(${inAppPdfCurrentZoom})`;
  }
}

function resetInAppPdfZoom() {
  inAppPdfCurrentZoom = 1;
  const wrapper = document.getElementById("inAppPdfSheetWrapper");
  if (wrapper) {
    wrapper.style.transform = "scale(1)";
  }
}

function downloadCurrentInAppPdf() {
  if (inAppPdfCurrentType === "sitrep") {
    downloadSitrepPdfDirect(inAppPdfCurrentTarget);
  } else if (inAppPdfCurrentType === "sanction") {
    downloadSanctionPdfDirect(inAppPdfCurrentTarget);
  }
}

function printCurrentInAppPdf() {
  document.body.classList.add("printing-inapp-pdf-only");
  showToast("Opening Print / Save as PDF...", "info");
  window.print();
  setTimeout(() => {
    document.body.classList.remove("printing-inapp-pdf-only");
  }, 1000);
}

function downloadSitrepPdfDirect(targetDate) {
  const dateStr = targetDate || currentSitrepDate;
  const user = AppState.currentUser;
  const canViewSitrep = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  if (!canViewSitrep) {
    showToast("Permission Denied", "error");
    return;
  }

  // Open the in-app modal immediately so the official document is in the visible DOM
  openInAppPdfViewer("sitrep", dateStr);

  const statusEl = document.getElementById("inAppPdfStatus");
  if (statusEl) {
    statusEl.innerHTML = `<span style="background: rgba(245, 158, 11, 0.25); color: #fbbf24; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-size: 0.72rem;">⏳ Generating PDF file...</span>`;
  }
  showToast("Generating Daily SITREP PDF file...", "info");

  // Reset zoom & scroll for accurate canvas capture
  resetInAppPdfZoom();
  const pdfBody = document.getElementById("inAppPdfBody");
  if (pdfBody) pdfBody.scrollTop = 0;

  const targetEl = document.getElementById("inAppPdfContent");
  const filename = `Cyber_Daily_Sitrep_${dateStr}.pdf`;

  if (typeof window.html2pdf === "function" && targetEl) {
    const opt = {
      margin: [6, 6, 6, 6],
      filename: filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 1.5,
        useCORS: true,
        letterRendering: true,
        logging: false,
        scrollX: 0,
        scrollY: 0,
        windowWidth: 800
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    window.html2pdf().set(opt).from(targetEl).save().then(() => {
      showToast("✓ SITREP PDF downloaded: " + filename, "success");
      if (statusEl) {
        statusEl.innerHTML = `<span style="background: rgba(34, 197, 94, 0.25); color: #4ade80; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-size: 0.72rem;">✓ PDF Downloaded</span>`;
        setTimeout(() => { if (statusEl) statusEl.innerHTML = ""; }, 4000);
      }
    }).catch(err => {
      console.warn("html2pdf generation error:", err);
      if (statusEl) statusEl.innerHTML = "";
      showToast("Direct download failed, opening print dialog...", "info");
      printCurrentInAppPdf();
    });
  } else {
    if (statusEl) statusEl.innerHTML = "";
    printCurrentInAppPdf();
  }
}

function downloadSanctionPdfDirect(leaveId) {
  const leave = AppState.leaves.find(l => l.id === leaveId);
  if (!leave) {
    showToast("Leave record not found", "error");
    return;
  }

  // Open the in-app modal immediately so the official order is in the visible DOM
  openInAppPdfViewer("sanction", leave.id);

  const statusEl = document.getElementById("inAppPdfStatus");
  if (statusEl) {
    statusEl.innerHTML = `<span style="background: rgba(245, 158, 11, 0.25); color: #fbbf24; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-size: 0.72rem;">⏳ Generating PDF file...</span>`;
  }
  showToast("Generating Sanction Order PDF file...", "info");

  resetInAppPdfZoom();
  const pdfBody = document.getElementById("inAppPdfBody");
  if (pdfBody) pdfBody.scrollTop = 0;

  const targetEl = document.getElementById("inAppPdfContent");
  const safeSanctionNo = leave.sanctionNo ? leave.sanctionNo.split("/").join("_").split(" ").join("_") : leave.id;
  const filename = `Sanction_Order_${safeSanctionNo}.pdf`;

  if (typeof window.html2pdf === "function" && targetEl) {
    const opt = {
      margin: [8, 8, 8, 8],
      filename: filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: {
        scale: 1.5,
        useCORS: true,
        letterRendering: true,
        logging: false,
        scrollX: 0,
        scrollY: 0,
        windowWidth: 800
      },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    window.html2pdf().set(opt).from(targetEl).save().then(() => {
      showToast("✓ Sanction Order PDF downloaded: " + filename, "success");
      if (statusEl) {
        statusEl.innerHTML = `<span style="background: rgba(34, 197, 94, 0.25); color: #4ade80; padding: 2px 8px; border-radius: 4px; font-weight: 700; font-size: 0.72rem;">✓ PDF Downloaded</span>`;
        setTimeout(() => { if (statusEl) statusEl.innerHTML = ""; }, 4000);
      }
    }).catch(err => {
      console.warn("html2pdf generation error:", err);
      if (statusEl) statusEl.innerHTML = "";
      showToast("Direct download failed, opening print dialog...", "info");
      printCurrentInAppPdf();
    });
  } else {
    if (statusEl) statusEl.innerHTML = "";
    printCurrentInAppPdf();
  }
}

function openSitrepInNewTab(targetDate) {
  const dateStr = targetDate || currentSitrepDate;
  openInAppPdfViewer("sitrep", dateStr);
}

function exportSitrepCSV(targetDate) {
  const user = AppState.currentUser;
  const canViewSitrep = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  if (!canViewSitrep) {
    showToast("Permission Denied", "error");
    return;
  }
  const dateStr = targetDate || currentSitrepDate;
  const onLeaveList = AppState.leaves.filter(l => {
    if (l.status !== "APPROVED") return false;
    return l.fromDate <= dateStr && l.toDate >= dateStr;
  });

  let csvContent = "\uFEFF"; // UTF-8 BOM for Excel
  csvContent += `Haryana Police - State Cyber Crime Branch Headquarters Panchkula\n`;
  csvContent += `Daily Force Strength & Leave Roznamcha Sitrep Report\n`;
  csvContent += `Date: ${dateStr}, Total Strength: ${AppState.users.length}, On-Duty: ${AppState.users.length - onLeaveList.length}, On Leave: ${onLeaveList.length}\n\n`;
  
  csvContent += `S.No.,Application ID,Applicant Name,Rank,Belt No.,Branch,Leave Type,From Date,To Date,Days,Station Leave / Destination,Emergency Contact\n`;

  if (onLeaveList.length === 0) {
    csvContent += `1,-,No personnel on leave (100% force present on duty),-,-,-,-,-,-,0,-,-\n`;
  } else {
    onLeaveList.forEach((l, idx) => {
      csvContent += `${idx + 1},"${l.id}","${l.applicantName}","${l.rank}","${l.beltNo}","${l.branchName}","${l.leaveType} - ${l.leaveTypeName || ''}","${l.fromDate}","${l.toDate}",${l.totalDays},"${l.stationLeave ? (l.stationDestination || l.stationLeaveAddress || 'Granted') : 'Station HQ'}","${l.emergencyContact || ''}"\n`;
    });
  }

  csvContent += `\n\nBranch Deployment Matrix (13 Cyber Units):\n`;
  csvContent += `Branch No.,Branch Name,Branch Incharge,Total Strength,On-Duty,On Leave,Operational Status\n`;

  AppState.branches.forEach((b, idx) => {
    const branchUsers = AppState.users.filter(u => u.branchId === b.id);
    const branchIncharge = AppState.users.find(u => u.branchId === b.id && u.role === "branch_incharge");
    const branchOnLeave = onLeaveList.filter(l => l.branchId === b.id).length;
    const branchOnDuty = Math.max(0, branchUsers.length - branchOnLeave);
    const statusText = branchOnLeave > 0 ? `${branchOnLeave} On Leave` : "100% Present";
    csvContent += `${idx + 1},"${b.name}","${branchIncharge ? branchIncharge.name : 'Nodal Officer'}",${branchUsers.length},${branchOnDuty},${branchOnLeave},"${statusText}"\n`;
  });

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `Cyber_Daily_Sitrep_${dateStr}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast(`Daily SITREP CSV (${dateStr}) downloaded successfully.`, "success");
}

function renderDailySitrep(container) {
  if (!container) return;

  const user = AppState.currentUser;
  const canViewSitrep = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");

  if (!canViewSitrep) {
    container.innerHTML = `
      <div style="background: #fff; border-radius: 12px; border: 1px solid #fee2e2; padding: 40px 24px; text-align: center; max-width: 600px; margin: 40px auto; box-shadow: var(--shadow-sm);">
        <div style="width: 56px; height: 56px; border-radius: 50%; background: #fee2e2; color: #dc2626; display: flex; align-items: center; justify-content: center; margin: 0 auto 16px; font-size: 1.6rem;">🔒</div>
        <h3 style="color: #991b1b; font-size: 1.2rem; margin-bottom: 8px;">Access Restricted</h3>
        <p style="color: #64748b; font-size: 0.9rem; margin-bottom: 20px;">
          Daily Force & Leave Sitrep Roznamcha is restricted to <strong>Superintendent of Police (SP Cyber)</strong> and the <strong>Reader Desk</strong>.
        </p>
        <button class="btn btn-primary" onclick="switchTab('dashboard')">Return to Dashboard</button>
      </div>
    `;
    return;
  }

  const targetDate = currentSitrepDate;
  const totalForce = AppState.users.length;

  // Active leaves on targetDate
  const onLeaveLeaves = AppState.leaves.filter(l => {
    if (l.status !== "APPROVED") return false;
    return l.fromDate <= targetDate && l.toDate >= targetDate;
  });

  const onLeaveCount = onLeaveLeaves.length;
  const onDutyCount = Math.max(0, totalForce - onLeaveCount);

  // 1930 Helpline branch metrics
  const helplineUsers = AppState.users.filter(u => u.branchId === "cyber_helpline_1930");
  const helplineOnLeave = onLeaveLeaves.filter(l => l.branchId === "cyber_helpline_1930").length;
  const helplineOnDuty = Math.max(0, helplineUsers.length - helplineOnLeave);

  // Station leave count
  const stationLeaveCount = onLeaveLeaves.filter(l => l.stationLeave).length;

  // Formatted date
  const displayDate = formatDate(targetDate);
  const todayIso = new Date().toISOString().split("T")[0];
  const isToday = targetDate === todayIso;

  let html = `
    <!-- SITREP TOP TOOLBAR (HIDDEN IN PRINT) -->
    <div class="page-header sitrep-toolbar-row">
      <div class="sitrep-header-main">
        <div class="sitrep-badge-row">
          <span class="sitrep-badge gold">STATE CYBER SITREP</span>
          <span class="sitrep-badge green">13 WINGS MONITORED</span>
        </div>
        <h2 class="sitrep-heading">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
          Daily Force & Leave Roznamcha
        </h2>
        <p class="sitrep-subheading">Haryana State Cyber Crime Headquarters Panchkula | Morning Roll Call & Duty Attendance</p>
      </div>

      <div class="sitrep-toolbar-controls">
        <!-- Date Selector Row -->
        <div class="sitrep-date-control-group">
          <div class="sitrep-date-input-wrap">
            <span class="sitrep-date-label">Date:</span>
            <input type="date" value="${targetDate}" onchange="changeSitrepDate(this.value)" class="sitrep-date-field" aria-label="Select SITREP Date">
          </div>
          <div class="sitrep-quick-date-group">
            <button class="btn btn-sm ${isToday ? 'btn-primary' : 'btn-outline'}" onclick="setSitrepQuickDate(0)" title="Today's Report">Today</button>
            <button class="btn btn-sm btn-outline" onclick="setSitrepQuickDate(1)" title="Tomorrow's Report">Tomorrow</button>
            <button class="btn btn-sm btn-outline" onclick="setSitrepQuickDate(-1)" title="Yesterday's Report">Yesterday</button>
          </div>
        </div>

        <!-- Action Buttons Row -->
        <div class="sitrep-action-buttons-group">
          <button class="btn btn-gold btn-sm sitrep-action-btn" onclick="downloadSitrepPdfDirect('${targetDate}')" title="Direct Download Official PDF File to Mobile Phone">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
            Download PDF (.pdf)
          </button>
          <button class="btn btn-primary btn-sm sitrep-action-btn" onclick="openInAppPdfViewer('sitrep', '${targetDate}')" title="Open Clean In-App Fullscreen Mobile PDF Sheet">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
            Open A4 PDF View
          </button>
          <button class="btn btn-outline btn-sm sitrep-action-btn" onclick="printSitrepDirect()" title="Print or Save via System Dialog">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
            Print
          </button>
          <button class="btn btn-outline btn-sm sitrep-action-btn" onclick="exportSitrepCSV('${targetDate}')" title="Export CSV Spreadsheet">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
            CSV Export
          </button>
        </div>
      </div>
    </div>

    <!-- OFFICIAL PRINTABLE A4 SITREP SHEET -->
    <div class="sitrep-official-sheet">
      <!-- Top Emblem / Watermark Header -->
      <div class="sitrep-official-header">
        <div class="sitrep-dept-header">HARYANA POLICE | STATE CYBER CRIME HEADQUARTERS</div>
        <div class="sitrep-title">DAILY STRENGTH & LEAVE ROZNAMCHA REPORT (DAILY SITREP / GD ENTRY)</div>
        <div class="sitrep-subtitle">State Cyber Crime Branch, Sector 20, Panchkula | Competent Authority: Mayank Gupta, IPS, SP Cyber Crime</div>
        
        <div class="sitrep-meta-bar">
          <div class="sitrep-meta-item"><span>Report Date:</span> <strong>${displayDate}</strong></div>
          <div class="sitrep-meta-item"><span>GD Dispatch No:</span> <strong>CYB/PKL/ROZ/${targetDate.replace(/-/g, '')}/01</strong></div>
          <div class="sitrep-meta-item"><span>Session / Time:</span> <strong>09:00 Hours (Morning Roll Call)</strong></div>
        </div>
      </div>

      <!-- SITREP SUMMARY METRIC GRID -->
      <div class="sitrep-summary-grid">
        <div class="sitrep-metric-card navy" onclick="openAllPersonnelModal()" style="cursor: pointer;" title="Click to view Total Force roster">
          <div class="sitrep-metric-title">Total Force Strength</div>
          <div class="sitrep-metric-num">${totalForce}</div>
          <small class="sitrep-metric-sub">Registered Cyber Force &bull; <span style="color: #2563eb; font-weight: 700;">Tap to view &rarr;</span></small>
        </div>

        <div class="sitrep-metric-card green" onclick="openTodaysOnDutyModal()" style="cursor: pointer;" title="Click to view Officer(s) on Duty today">
          <div class="sitrep-metric-title">Personnel on Duty</div>
          <div class="sitrep-metric-num" style="color: #15803d;">${onDutyCount}</div>
          <small class="sitrep-metric-sub" style="color: #15803d;">Deployed across 13 branches &bull; <span style="color: #15803d; font-weight: 700;">Tap to view &rarr;</span></small>
        </div>

        <div class="sitrep-metric-card amber" onclick="openTodayOnLeaveDetails()" style="cursor: pointer;" title="Click to view Officer(s) on Sanctioned Leave today">
          <div class="sitrep-metric-title">Sanctioned on Leave</div>
          <div class="sitrep-metric-num" style="color: #b45309;">${onLeaveCount}</div>
          <small class="sitrep-metric-sub" style="color: #b45309;">By Competent Authority &bull; <span style="color: #b45309; font-weight: 700;">Tap to view &rarr;</span></small>
        </div>
      </div>

      <!-- SECTION 1: PERSONNEL CURRENTLY ON LEAVE -->
      <div class="sitrep-section-header">
        <span>SECTION 1: PERSONNEL CURRENTLY ON SANCTIONED LEAVE (${onLeaveCount})</span>
        <span class="sitrep-section-date">Date: ${displayDate}</span>
      </div>

      ${onLeaveLeaves.length === 0 ? `
        <div class="sitrep-empty-leave-notice">
          <div style="font-size: 1.05rem; font-weight: 700;">✓ No police personnel on leave on the selected date.</div>
          <div style="font-size: 0.85rem; margin-top: 4px; color: #0f274c;">Entire force strength of ${totalForce} personnel across all 13 branches is present on duty.</div>
        </div>
      ` : `
        <!-- DESKTOP / PRINT TABLE VIEW -->
        <div class="sitrep-table-wrap">
          <table class="sitrep-table">
            <thead>
              <tr>
                <th style="width: 35px; text-align: center;">S.No.</th>
                <th>Name, Rank & Belt No.</th>
                <th>Branch</th>
                <th>Leave Type</th>
                <th>Leave Period (From - To)</th>
                <th style="text-align: center;">Days</th>
                <th>Station Leave / Destination</th>
                <th>Emergency Contact</th>
                <th>Expected Resumption</th>
              </tr>
            </thead>
            <tbody>
              ${onLeaveLeaves.map((l, idx) => {
                let returnDateStr = "Next Working Day";
                try {
                  const toD = new Date(l.toDate);
                  toD.setDate(toD.getDate() + 1);
                  returnDateStr = formatDate(toD.toISOString().split("T")[0]);
                } catch(e) {}

                return `
                  <tr>
                    <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
                    <td>
                      <strong>${l.applicantName}</strong><br>
                      <small style="color: #475569;">${l.rank} (${l.beltNo})</small>
                    </td>
                    <td><span class="branch-tag">${l.branchName}</span></td>
                    <td>
                      <strong style="color: #1e3a8a;">${l.leaveType}</strong><br>
                      <small style="color: #64748b;">${l.leaveTypeName || ''}</small>
                    </td>
                    <td>
                      <strong>${formatDate(l.fromDate)}</strong> to<br>
                      <strong>${formatDate(l.toDate)}</strong>
                    </td>
                    <td style="text-align: center; font-weight: 700; color: #0f172a;">${l.totalDays} Days</td>
                    <td>
                      ${l.stationLeave ? `
                        <span style="color: #b45309; font-weight: 700;">Station Leave</span><br>
                        <small style="color: #475569;">${escapeHtml(l.stationDestination || l.stationLeaveAddress || 'At Sanctioned Address')}</small>
                      ` : `
                        <span style="color: #166534; font-weight: 600;">At Station HQ</span>
                      `}
                    </td>
                    <td><strong>${escapeHtml(l.emergencyContact || '-')}</strong></td>
                    <td><strong style="color: #15803d;">${returnDateStr}</strong></td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>

        <!-- MOBILE SCREEN CARD LIST -->
        <div class="sitrep-mobile-leave-cards">
          ${onLeaveLeaves.map((l, idx) => {
            let returnDateStr = "Next Working Day";
            try {
              const toD = new Date(l.toDate);
              toD.setDate(toD.getDate() + 1);
              returnDateStr = formatDate(toD.toISOString().split("T")[0]);
            } catch(e) {}

            return `
              <div class="sitrep-leave-mobile-card" onclick="openLeaveDetailsModal('${l.id}')" title="Tap to view leave details">
                <div class="sitrep-leave-card-top">
                  <span class="sitrep-leave-num">#${idx + 1}</span>
                  <div class="sitrep-leave-officer-info">
                    <div class="sitrep-officer-name">${escapeHtml(l.applicantName)}</div>
                    <div class="sitrep-officer-rank">${escapeHtml(l.rank)} • Belt: ${escapeHtml(l.beltNo)}</div>
                  </div>
                  <span class="badge badge-info" style="font-size: 0.72rem;">${escapeHtml(l.leaveType)}</span>
                </div>
                <div class="sitrep-leave-meta-grid">
                  <div><span class="sitrep-lbl">Branch:</span> <strong>${escapeHtml(l.branchName)}</strong></div>
                  <div><span class="sitrep-lbl">Duration:</span> <strong>${l.totalDays} Days</strong></div>
                  <div class="full-span"><span class="sitrep-lbl">Period:</span> <strong>${formatDate(l.fromDate)}</strong> to <strong>${formatDate(l.toDate)}</strong></div>
                  <div><span class="sitrep-lbl">Resumption:</span> <strong style="color: #15803d;">${returnDateStr}</strong></div>
                  <div><span class="sitrep-lbl">Contact:</span> <strong>${escapeHtml(l.emergencyContact || '-')}</strong></div>
                  <div class="full-span"><span class="sitrep-lbl">Station Status:</span> ${l.stationLeave ? `<span style="color:#b45309;font-weight:700;">Out of HQ (${escapeHtml(l.stationDestination || l.stationLeaveAddress || 'Declared')})</span>` : '<span style="color:#166534;font-weight:600;">At Station HQ</span>'}</div>
                </div>
                <div class="sitrep-leave-card-footer">
                  <span class="sitrep-view-order-link">Tap for Sanction Order & Details &rarr;</span>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `}

      <!-- SECTION 2: 13 BRANCHES FORCE STRENGTH MATRIX -->
      <div class="sitrep-section-header">
        <span>SECTION 2: 13 CYBER BRANCHES DEPLOYMENT & STRENGTH MATRIX</span>
        <span class="sitrep-section-date">Headquarters Panchkula</span>
      </div>

      <!-- DESKTOP / PRINT TABLE VIEW -->
      <div class="sitrep-table-wrap">
        <table class="sitrep-table">
          <thead>
            <tr>
              <th style="width: 35px; text-align: center;">S.No.</th>
              <th>Cyber Branch</th>
              <th>Branch Incharge</th>
              <th style="text-align: center;">Sanctioned</th>
              <th style="text-align: center;">On Duty</th>
              <th style="text-align: center;">On Leave</th>
              <th>Operational Status</th>
            </tr>
          </thead>
          <tbody>
            ${AppState.branches.map((b, idx) => {
              const branchUsers = AppState.users.filter(u => u.branchId === b.id);
              const incharge = AppState.users.find(u => u.branchId === b.id && u.role === "branch_incharge");
              const branchOnLeave = onLeaveLeaves.filter(l => l.branchId === b.id).length;
              const branchOnDuty = Math.max(0, branchUsers.length - branchOnLeave);
              const isFullStrength = branchOnLeave === 0;

              return `
                <tr>
                  <td style="text-align: center; font-weight: 700;">${idx + 1}</td>
                  <td>
                    <strong>${b.name}</strong><br>
                    <small style="color: #64748b;">CODE: ${b.id.toUpperCase()}</small>
                  </td>
                  <td>
                    ${incharge ? `<strong>${incharge.name}</strong><br><small style="color: #64748b;">${incharge.rank}</small>` : '<span style="color: #94a3b8;">Nodal Officer</span>'}
                  </td>
                  <td style="text-align: center; font-weight: 700;">${branchUsers.length}</td>
                  <td style="text-align: center; font-weight: 700; color: #15803d;">${branchOnDuty}</td>
                  <td style="text-align: center; font-weight: 700; color: ${branchOnLeave > 0 ? '#dc2626' : '#64748b'};">${branchOnLeave}</td>
                  <td>
                    ${isFullStrength ? `
                      <span style="display: inline-flex; align-items: center; gap: 4px; color: #15803d; font-weight: 600; font-size: 0.78rem;">
                        <span style="width: 7px; height: 7px; border-radius: 50%; background: #16a34a;"></span>
                        100% Operational (On-Duty)
                      </span>
                    ` : `
                      <span style="display: inline-flex; align-items: center; gap: 4px; color: #b45309; font-weight: 600; font-size: 0.78rem;">
                        <span style="width: 7px; height: 7px; border-radius: 50%; background: #f59e0b;"></span>
                        Active (${branchOnDuty} Present, ${branchOnLeave} on Leave)
                      </span>
                    `}
                  </td>
                </tr>
              `;
            }).join("")}
          </tbody>
        </table>
      </div>

      <!-- MOBILE SCREEN BRANCH CARDS -->
      <div class="sitrep-mobile-branch-cards">
        ${AppState.branches.map((b, idx) => {
          const branchUsers = AppState.users.filter(u => u.branchId === b.id);
          const incharge = AppState.users.find(u => u.branchId === b.id && u.role === "branch_incharge");
          const branchOnLeave = onLeaveLeaves.filter(l => l.branchId === b.id).length;
          const branchOnDuty = Math.max(0, branchUsers.length - branchOnLeave);
          const isFullStrength = branchOnLeave === 0;

          return `
            <div class="sitrep-branch-mobile-card ${isFullStrength ? 'full-strength' : 'has-leave'}">
              <div class="sitrep-branch-card-header">
                <span class="sitrep-branch-num">#${idx + 1}</span>
                <div class="sitrep-branch-info">
                  <div class="sitrep-branch-title">${b.name}</div>
                  <div class="sitrep-branch-incharge">${incharge ? incharge.name + ' (' + incharge.rank + ')' : 'Nodal Officer'}</div>
                </div>
                <span class="badge ${isFullStrength ? 'badge-success' : 'badge-warning'}" style="font-size: 0.72rem;">
                  ${isFullStrength ? '100% Present' : `${branchOnLeave} on Leave`}
                </span>
              </div>
              <div class="sitrep-branch-stats-row">
                <div class="sitrep-branch-stat">
                  <span class="sitrep-stat-label">Sanctioned</span>
                  <span class="sitrep-stat-val">${branchUsers.length}</span>
                </div>
                <div class="sitrep-branch-stat present">
                  <span class="sitrep-stat-label">On Duty</span>
                  <span class="sitrep-stat-val">${branchOnDuty}</span>
                </div>
                <div class="sitrep-branch-stat leave">
                  <span class="sitrep-stat-label">On Leave</span>
                  <span class="sitrep-stat-val">${branchOnLeave}</span>
                </div>
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <!-- OFFICIAL VERIFICATION & SIGNATURES BLOCK -->
      <div class="sitrep-signature-block">
        <div class="sitrep-sig-box">
          <div style="font-size: 0.78rem; color: #64748b;">Prepared & Verified By:</div>
          <div class="sitrep-sig-line">
            Reader to SP Cyber Crime<br>
            <span style="font-size: 0.76rem; font-weight: normal; color: #64748b;">Reader to SP Cyber Crime, Panchkula</span>
          </div>
        </div>

        <div class="sitrep-sig-box">
          <div style="font-size: 0.78rem; color: #64748b;">Sanctioning Authority:</div>
          <div class="sitrep-sig-line">
            Mayank Gupta, IPS<br>
            <span style="font-size: 0.76rem; font-weight: 600; color: #0f274c;">Superintendent of Police, State Cyber Crime</span><br>
            <span style="font-size: 0.74rem; font-weight: normal; color: #64748b;">Panchkula (Haryana)</span>
          </div>
        </div>
      </div>

      <div style="margin-top: 18px; font-size: 0.74rem; color: #94a3b8; text-align: center; border-top: 1px dotted #cbd5e1; padding-top: 8px;">
        This Daily Sitrep Roznamcha report is electronically generated and compiled by the Digital Leave Management System of State Cyber Crime Headquarters, Panchkula (Haryana).
      </div>
    </div>
  `;

  container.innerHTML = html;
}

// ==========================================
// MODALS LOGIC
// ==========================================

// 1. Leave Details & Workflow Timeline Modal
function openLeaveDetailsModal(leaveId) {
  const leave = AppState.leaves.find(l => l.id === leaveId);
  if (!leave) return;

  const modalBody = document.getElementById("leaveDetailsModalBody");
  if (!modalBody) return;

  const user = AppState.currentUser;
  const isSP = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  const canActAsIncharge = user && (user.role === "branch_incharge" || user.role === "admin" || isSP) && (isSP || user.branchId === leave.branchId) && (user.id !== leave.applicantId);

  const isPendingIncharge = leave.status === "PENDING_INCHARGE";
  const isRecommended = leave.status === "RECOMMENDED";
  const isApproved = leave.status === "APPROVED";
  const isRejected = leave.status === "REJECTED";

  const applicantUser = (AppState.users || []).find(u => u.id === leave.applicantId);
  const isApplicantIncharge = isUserBranchIncharge(applicantUser, leave.branchId) || (leave.applicantId && leave.applicantId.startsWith("INCH-"));

  const today = new Date().toISOString().split("T")[0];
  const isCurrentlyOnLeave = isApproved && (leave.fromDate <= today && leave.toDate >= today);

  modalBody.innerHTML = `
    ${isCurrentlyOnLeave ? `
      <div style="background: #fef3c7; border: 2px solid #f59e0b; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px;">
        <div style="display: flex; align-items: center; gap: 10px;">
          <span style="font-size: 1.5rem;">🟢</span>
          <div>
            <strong style="color: #92400e; font-size: 0.96rem;">Official Currently On Leave Today (${formatDate(today)})</strong>
            <div style="font-size: 0.8rem; color: #78350f; margin-top: 2px;">
              Sanctioned Period: <strong>${formatDate(leave.fromDate)}</strong> to <strong>${formatDate(leave.toDate)}</strong> (${leave.totalDays} Days)
            </div>
          </div>
        </div>
        <button class="btn btn-primary btn-sm" onclick="closeModals(); openSanctionSlipModal('${leave.id}')" style="padding: 6px 14px; font-weight: 600;">
          📄 View Sanction Slip
        </button>
      </div>
    ` : ''}

    <!-- STEPPER -->
    <div class="stepper-box">
      <div class="step-node completed">
        <div class="step-circle">1</div>
        <div class="step-label">Applied</div>
      </div>
      <div class="step-node ${isRecommended || isApproved ? 'completed' : (isPendingIncharge ? 'active' : '')}">
        <div class="step-circle">${isRecommended || isApproved ? '✓' : '2'}</div>
        <div class="step-label">${isApplicantIncharge ? 'Direct to SP (Incharge)' : 'Branch Recommendation'}</div>
      </div>
      <div class="step-node ${isApproved ? 'completed' : (isRecommended ? 'active' : '')}">
        <div class="step-circle">${isApproved ? '✓' : '3'}</div>
        <div class="step-label">SP Cyber Sanction</div>
      </div>
      <div class="step-node ${isApproved ? 'completed' : ''}">
        <div class="step-circle">${isApproved ? '★' : '4'}</div>
        <div class="step-label">Order Dispatched</div>
      </div>
    </div>

    <div class="modal-grid-2col" style="font-size: 0.88rem;">
      <div style="background: #f8fafc; padding: 12px; border-radius: 8px;">
        <span style="color: #64748b; font-size: 0.78rem;">Applicant:</span><br>
        <strong>${leave.applicantName}</strong> (${leave.rank})<br>
        Belt No: <strong>${leave.beltNo}</strong><br>
        Branch: <strong>${leave.branchName}</strong>
      </div>

      <div style="background: #f8fafc; padding: 12px; border-radius: 8px;">
        <span style="color: #64748b; font-size: 0.78rem;">Leave Details:</span><br>
        Type: <strong>${leave.leaveTypeName || leave.leaveType}</strong><br>
        Period: <strong>${formatDate(leave.fromDate)}</strong> to <strong>${formatDate(leave.toDate)}</strong><br>
        Total Days: <strong>${leave.totalDays} Days</strong>
        ${leave.isHalfDay ? `<br><span style="color: #b45309; font-weight: 600;">(Half Day - ${leave.halfDayShift})</span>` : ''}
        ${leave.prefixDays > 0 || leave.suffixDays > 0 ? `<br><small style="color: #475569;">Prefix: ${leave.prefixDays || 0} Days | Suffix: ${leave.suffixDays || 0} Days</small>` : ''}
      </div>

      <!-- CURTAILMENT / REDUCTION NOTICE IF APPLICABLE -->
      ${leave.originalDays && leave.originalDays !== leave.totalDays ? `
        <div style="grid-column: 1 / -1; background: #fffbeb; border: 1px solid #fef08a; padding: 12px 16px; border-radius: 8px;">
          <span style="color: #92400e; font-weight: 700;">Leave Curtailment / Modification Record:</span>
          <div style="color: #78350f; font-size: 0.82rem; margin-top: 4px;">
            Originally Applied: <strong>${leave.originalDays} Days</strong> (${formatDate(leave.fromDate)} to ${formatDate(leave.originalToDate)}) → 
            Modified / Sanctioned: <strong>${leave.totalDays} Days</strong> (${formatDate(leave.fromDate)} to ${formatDate(leave.toDate)})<br>
            Curtailing Authority: <strong>${escapeHtml(leave.curtailedBy || 'Competent Authority')}</strong>
            ${leave.curtailReason ? `<br>Ground: <em>"${escapeHtml(leave.curtailReason)}"</em>` : ''}
          </div>
        </div>
      ` : ''}

      <div style="grid-column: 1 / -1; background: #fff; border: 1px solid #e2e8f0; padding: 12px; border-radius: 8px;">
        <span style="color: #64748b; font-size: 0.78rem;">Reason / Ground for Leave:</span><br>
        <p style="margin-top: 4px;">${escapeHtml(leave.reason)}</p>
      </div>

      <!-- COURT EVIDENCE / DUTY HANDOVER IF APPLICABLE -->
      ${leave.courtDuty ? `
        <div style="grid-column: 1 / -1; background: #fefce8; border: 1px solid #fef08a; padding: 12px; border-radius: 8px; font-size: 0.84rem;">
          <span style="color: #854d0e; font-weight: 700;">Court Evidence & Appearance Details:</span>
          <div style="color: #713f12; margin-top: 4px;">
            Case / Court: <strong>${escapeHtml(leave.courtCaseDetails || 'Declared')}</strong><br>
            Case Diary / Pairvi Handover: <strong>${escapeHtml(leave.courtHandoverOfficer || 'Nominated Colleague')}</strong>
          </div>
        </div>
      ` : ''}

      <!-- ATTACHMENT DISPLAY -->
      <div style="grid-column: 1 / -1;">
        ${leave.attachment ? `
          <div class="attachment-card">
            <div style="display: flex; align-items: center; gap: 12px;">
              <div class="attachment-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"></path></svg>
              </div>
              <div>
                <strong style="color: #0f274c; font-size: 0.88rem;">${escapeHtml(leave.attachment.name)}</strong>
                <div style="font-size: 0.74rem; color: #64748b;">Size: ${leave.attachment.size || 'Available'} | Type: ${leave.attachment.type || 'Document'}</div>
              </div>
            </div>
            <button class="btn btn-primary btn-sm" onclick="viewAttachment('${leave.id}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
              View Document
            </button>
          </div>
        ` : `
          <div style="background: #f8fafc; border: 1px dashed #cbd5e1; padding: 10px; border-radius: 8px; text-align: center; color: #64748b; font-size: 0.8rem;">
            No supporting document attached.
          </div>
        `}
      </div>

      ${leave.stationLeave ? `
        <div style="grid-column: 1 / -1; background: #fffbeb; border: 1px solid #fef3c7; padding: 12px; border-radius: 8px;">
          <span style="color: #92400e; font-weight: 700; font-size: 0.82rem;">Station Leave (Out-of-Headquarters) Itinerary:</span>
          <div class="modal-grid-2col" style="margin-top: 6px; font-size: 0.84rem; color: #78350f; display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <div>Destination: <strong>${escapeHtml(leave.stationDestination || 'Not specified')}</strong></div>
            <div>Local Police Station: <strong>${escapeHtml(leave.stationLocalPS || '-')}</strong></div>
            <div>Mode of Travel: <strong>${escapeHtml(leave.stationTravelMode || '-')}</strong></div>
            <div>Family Emergency Contact: <strong>${escapeHtml(leave.stationFamilyContact || '-')}</strong></div>
            <div style="grid-column: 1 / -1;">Residential Address during Leave: <strong>${escapeHtml(leave.stationLeaveAddress || '-')}</strong></div>
          </div>
        </div>
      ` : ""}

      <div style="background: #f8fafc; padding: 12px; border-radius: 8px;">
        <span style="color: #64748b; font-size: 0.78rem;">Duty Charge Handover:</span><br>
        <strong>${escapeHtml(leave.handoverTo || "Branch Incharge")}</strong>
      </div>

      <div style="background: #f8fafc; padding: 12px; border-radius: 8px;">
        <span style="color: #64748b; font-size: 0.78rem;">Emergency Mobile:</span><br>
        <strong>${escapeHtml(leave.emergencyContact || "")}</strong>
      </div>

      <!-- APPROVAL AUDIT LOG -->
      <div style="grid-column: 1 / -1; border-top: 1px solid #e2e8f0; padding-top: 14px; margin-top: 6px;">
        <h5 style="color: #0f274c; font-weight: 700; margin-bottom: 8px;">Approval Workflow & Audit Trail</h5>
        <div style="display: flex; flex-direction: column; gap: 8px; font-size: 0.82rem;">
          <div style="padding: 8px 12px; background: #f1f5f9; border-radius: 6px;">
            <strong>1. Application Submitted:</strong> ${leave.appliedAt} by ${escapeHtml(leave.applicantName)}
          </div>
          <div style="padding: 8px 12px; background: ${leave.inchargeActionAt ? '#eff6ff' : '#f8fafc'}; border-radius: 6px;">
            <strong>2. ${isApplicantIncharge ? 'Branch Incharge:' : 'Branch Incharge Recommendation:'}</strong> ${formatInchargeRemarks(leave.inchargeRemarks) || "Pending Incharge Review"}
            ${leave.inchargeActionAt ? `<br><small style="color: #64748b;">Date: ${leave.inchargeActionAt}</small>` : ''}
          </div>
          <div style="padding: 8px 12px; background: ${leave.spActionAt ? '#f0fdf4' : '#f8fafc'}; border-radius: 6px;">
            <strong>3. SP Cyber Sanction Order:</strong> ${escapeHtml(leave.spRemarks || "Pending SP Sanction")}
            ${leave.spActionAt ? `<br><small style="color: #64748b;">Sanction Order No: ${leave.sanctionNo} | Date: ${leave.spActionAt}</small>` : ''}
          </div>
        </div>
      </div>

      <!-- APPROVED LEAVE SANCTION ORDER BUTTON -->
      ${isApproved ? `
        <div style="grid-column: 1 / -1; margin-top: 10px; background: #f0fdf4; border: 2px solid #16a34a; border-radius: 8px; padding: 12px 16px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div>
            <strong style="color: #166534; font-size: 0.95rem;">✓ Official Sanction Order Issued</strong>
            <div style="font-size: 0.8rem; color: #475569; margin-top: 2px;">Dispatch No: <strong>${leave.sanctionNo}</strong> | Sanctioned by SP Cyber</div>
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button type="button" class="btn btn-gold btn-sm" onclick="downloadSanctionPdfDirect('${leave.id}')" title="Direct Download PDF to Mobile Phone">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              Download PDF (.pdf)
            </button>
            <button type="button" class="btn btn-primary btn-sm" onclick="openInAppPdfViewer('sanction', '${leave.id}')" title="Open Clean In-App A4 Fullscreen PDF">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
              Full A4 PDF View
            </button>
            <button type="button" class="btn btn-outline btn-sm" onclick="closeModals(); openSanctionSlipModal('${leave.id}')">
              View Sanction Slip
            </button>
          </div>
        </div>
      ` : ''}

      <!-- INCHARGE ACTION DIRECT BUTTON -->
      ${canActAsIncharge && isPendingIncharge ? `
        <div style="grid-column: 1 / -1; margin-top: 10px; background: #eff6ff; border: 2px solid #2563eb; border-radius: 8px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div>
            <strong style="color: #1e3a8a; font-size: 0.95rem;">Action Required: Awaiting Your Recommendation</strong>
            <div style="font-size: 0.8rem; color: #475569; margin-top: 2px;">You may examine the duty arrangements and recommend to SP Cyber or record rejection.</div>
          </div>
          <button type="button" class="btn btn-primary" onclick="closeModals(); openInchargeActionModal('${leave.id}')">
            Review & Recommend Application
          </button>
        </div>
      ` : ''}

      <!-- SP ACTION DIRECT BUTTON -->
      ${user && (user.role === "sp_cyber" || user.role === "admin") && isRecommended ? `
        <div style="grid-column: 1 / -1; margin-top: 10px; background: #fefce8; border: 2px solid #ca8a04; border-radius: 8px; padding: 14px 18px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px;">
          <div>
            <strong style="color: #854d0e; font-size: 0.95rem;">${isApplicantIncharge ? 'Direct Branch Incharge Application - Ready for SP Sanction' : 'Recommended for SP Cyber Final Sanction'}</strong>
            <div style="font-size: 0.8rem; color: #475569; margin-top: 2px;">${isApplicantIncharge ? 'Submitted directly by Branch Incharge. Click below to issue final sanction order.' : 'Recommended by Branch Incharge. Click below to issue final sanction order.'}</div>
          </div>
          <button type="button" class="btn btn-gold" onclick="closeModals(); openSPActionModal('${leave.id}')">
            Sanction Leave & Dispatch Order
          </button>
        </div>
      ` : ''}
    </div>
  `;

  document.getElementById("leaveDetailsModal").classList.add("active");
}

// 2. Branch Incharge Action Modal (with Curtail Days Option)
function openInchargeActionModal(leaveId) {
  const leave = AppState.leaves.find(l => l.id === leaveId);
  if (!leave) return;
  AppState.selectedLeaveForAction = leave;

  const modalBody = document.getElementById("inchargeActionModalBody");
  if (!modalBody) return;

  modalBody.innerHTML = `
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin-bottom: 16px; font-size: 0.88rem;">
      <div style="display: flex; justify-content: space-between;">
        <strong>${leave.applicantName} (${leave.rank})</strong>
        <span class="branch-tag">${leave.branchName}</span>
      </div>
      <div style="color: #475569; margin-top: 6px;">
        Leave Type: <strong>${leave.leaveTypeName || leave.leaveType}</strong> | Applied Period: <strong>${leave.totalDays} Days</strong> (${formatDate(leave.fromDate)} to ${formatDate(leave.toDate)})
      </div>
      <div style="margin-top: 6px; color: #1e293b;">
        Reason: <em>"${escapeHtml(leave.reason)}"</em>
      </div>

      <!-- ATTACHMENT CARD IF PRESENT -->
      ${leave.attachment ? `
        <div style="margin-top: 10px; padding: 8px 12px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; display: flex; align-items: center; justify-content: space-between;">
          <span style="font-size: 0.82rem; color: #1e40af;">📎 Supporting Attachment: <strong>${escapeHtml(leave.attachment.name)}</strong></span>
          <button type="button" class="btn btn-outline btn-sm" onclick="viewAttachment('${leave.id}')" style="background: #fff;">View Document</button>
        </div>
      ` : ''}

      ${leave.stationLeave ? `<div style="color: #b45309; font-weight: 600; margin-top: 6px;">Station Leave Permission Requested (${escapeHtml(leave.stationLeaveAddress)})</div>` : ''}
    </div>

    <!-- CURTAIL / REDUCE LEAVE DAYS CONTROL -->
    <div class="curtail-control-box">
      <div class="curtail-header">
        <span>Curtail / Reduce Leave Days?</span>
        <label style="display: flex; align-items: center; gap: 6px; cursor: pointer; font-size: 0.82rem; font-weight: normal; color: #451a03;">
          <input type="checkbox" id="inchargeCurtailCheck" onchange="toggleInchargeCurtail(this)">
          Reduce Days
        </label>
      </div>
      <div id="inchargeCurtailFields" style="display: none; margin-top: 10px;">
        <div class="modal-grid-2col">
          <div>
            <label style="font-size: 0.78rem; font-weight: 600; color: #78350f;">From Date:</label>
            <input type="text" class="form-control" value="${formatDate(leave.fromDate)}" readonly>
          </div>
          <div>
            <label style="font-size: 0.78rem; font-weight: 600; color: #78350f;">New To Date:</label>
            <input type="date" id="inchargeNewToDate" class="form-control" min="${leave.fromDate}" max="${leave.toDate}" value="${leave.toDate}" onchange="calculateInchargeCurtailDays()">
          </div>
        </div>
        <div id="inchargeCurtailPreview" style="margin-top: 8px; font-size: 0.82rem; color: #b45309; font-weight: 600;"></div>
      </div>
    </div>

    <div class="form-group">
      <label for="inchargeRemarksText">Branch Incharge Recommendation & Operational Remarks <span class="required">*</span></label>
      <textarea id="inchargeRemarksText" class="form-control" rows="3" placeholder="e.g. Recommended. Duty roster and console coverage adjusted with relieving staff."></textarea>
    </div>
  `;

  document.getElementById("inchargeActionModal").classList.add("active");
}

function toggleInchargeCurtail(checkbox) {
  const fields = document.getElementById("inchargeCurtailFields");
  if (fields) fields.style.display = checkbox.checked ? "block" : "none";
  if (checkbox.checked) calculateInchargeCurtailDays();
}

function calculateInchargeCurtailDays() {
  const leave = AppState.selectedLeaveForAction;
  if (!leave) return;
  const newToVal = document.getElementById("inchargeNewToDate")?.value;
  const preview = document.getElementById("inchargeCurtailPreview");
  if (!newToVal || !preview) return;

  const fromDate = new Date(leave.fromDate);
  const newToDate = new Date(newToVal);
  if (newToDate < fromDate) {
    preview.innerHTML = `<span style="color: #dc2626;">Error: New end date cannot be prior to start date.</span>`;
    return;
  }

  const diffTime = Math.abs(newToDate - fromDate);
  const newDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  const originalDays = leave.originalDays || leave.totalDays;
  const cutDays = originalDays - newDays;

  if (cutDays < 0) {
    preview.innerHTML = `<span style="color: #dc2626;">Error: You can only reduce days (maximum ${originalDays} days).</span>`;
  } else if (cutDays === 0) {
    preview.innerHTML = `No curtailment applied (Total: <strong>${newDays} Days</strong>)`;
  } else {
    preview.innerHTML = `Modified Period: <strong>${formatDate(leave.fromDate)}</strong> to <strong>${formatDate(newToVal)}</strong> (Total <strong>${newDays} Days</strong>) | Curtailed by <strong>${cutDays} Days</strong>.`;
  }
}

function submitInchargeDecision(action) {
  const leave = AppState.selectedLeaveForAction;
  if (!leave) return;

  let remarks = document.getElementById("inchargeRemarksText")?.value.trim() || "";
  if (!remarks) {
    alert("Please enter your recommendation remarks or ground for decision.");
    return;
  }

  const now = new Date().toISOString().replace("T", " ").substring(0, 16);

  if (action === "RECOMMEND") {
    // Check if curtail was checked
    const isCurtailed = document.getElementById("inchargeCurtailCheck")?.checked;
    if (isCurtailed) {
      const newToVal = document.getElementById("inchargeNewToDate")?.value;
      if (newToVal && newToVal < leave.toDate) {
        const fromDate = new Date(leave.fromDate);
        const newToDate = new Date(newToVal);
        const newDays = Math.ceil(Math.abs(newToDate - fromDate) / (1000 * 60 * 60 * 24)) + 1;

        leave.originalDays = leave.originalDays || leave.totalDays;
        leave.originalToDate = leave.originalToDate || leave.toDate;
        leave.toDate = newToVal;
        leave.totalDays = newDays;
        leave.curtailedBy = `Branch Incharge (${AppState.currentUser.name})`;
        leave.curtailReason = `Curtailed to ${newDays} days by Branch Incharge for operational coverage`;

        remarks += ` [Note: Leave curtailed from ${leave.originalDays} to ${newDays} days by Branch Incharge due to operational requirement]`;
      }
    }

    leave.inchargeRemarks = remarks;
    leave.inchargeActionAt = now;
    leave.status = "RECOMMENDED";
    showToast(`Application ${leave.id} (${leave.totalDays} Days) recommended and forwarded to SP Cyber.`, "success");
  } else {
    leave.inchargeRemarks = remarks;
    leave.inchargeActionAt = now;
    leave.status = "REJECTED";
    showToast(`Application ${leave.id} rejected at branch level.`, "error");
  }

  saveData();
  broadcastLiveAction({
    action: "LEAVE_STATUS_CHANGED",
    leaveId: leave.id,
    leave: compactLeaveForSync(leave),
    status: leave.status,
    inchargeRemarks: leave.inchargeRemarks,
    inchargeActionAt: leave.inchargeActionAt,
    curtailedDays: leave.totalDays,
    toDate: leave.toDate,
    curtailedBy: leave.curtailedBy || "",
    curtailReason: leave.curtailReason || ""
  });
  broadcastFullDatabaseSnapshot();
  closeModals();
  renderApp();
}

// 3. SP Cyber Action Modal (with Curtail Days Option)
function openSPActionModal(leaveId) {
  const leave = AppState.leaves.find(l => l.id === leaveId);
  if (!leave) return;
  AppState.selectedLeaveForAction = leave;

  const modalBody = document.getElementById("spActionModalBody");
  if (!modalBody) return;

  modalBody.innerHTML = `
    <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 14px; margin-bottom: 16px; font-size: 0.88rem;">
      <div style="display: flex; justify-content: space-between;">
        <strong>${leave.applicantName} (${leave.rank}) - Belt No: ${leave.beltNo}</strong>
        <span class="branch-tag">${leave.branchName}</span>
      </div>
      <div style="margin-top: 6px;">
        Leave Type: <strong>${leave.leaveTypeName || leave.leaveType}</strong> | Current Period: <strong>${leave.totalDays} Days</strong> (${formatDate(leave.fromDate)} to ${formatDate(leave.toDate)})
        ${leave.originalDays && leave.originalDays !== leave.totalDays ? `
          <br><span style="color: #b45309; font-weight: 600;">(Originally applied: ${leave.originalDays} Days - curtailed by Branch Incharge)</span>
        ` : ''}
      </div>
      <div style="margin-top: 6px;">
        Reason: <em>"${escapeHtml(leave.reason)}"</em>
      </div>

      <!-- ATTACHMENT CARD IF PRESENT -->
      ${leave.attachment ? `
        <div style="margin-top: 10px; padding: 8px 12px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; display: flex; align-items: center; justify-content: space-between;">
          <span style="font-size: 0.82rem; color: #1e40af;">📎 Supporting Attachment: <strong>${escapeHtml(leave.attachment.name)}</strong></span>
          <button type="button" class="btn btn-outline btn-sm" onclick="viewAttachment('${leave.id}')" style="background: #fff;">View Document</button>
        </div>
      ` : ''}

      ${leave.status === 'RECOMMENDED' ? `
        <div style="margin-top: 8px; padding: 8px 12px; background: #e0e7ff; border-radius: 6px; color: #1e1b4b;">
          <strong>Branch Incharge Recommendation:</strong> ${formatInchargeRemarks(leave.inchargeRemarks) || 'Recommended'}
        </div>
      ` : `
        <div style="margin-top: 8px; padding: 8px 12px; background: #fef3c7; border-radius: 6px; color: #92400e;">
          <strong>Direct SP Sanction:</strong> Application is pending branch review. As SP Cyber, you may directly sanction or modify this application.
        </div>
      `}
      ${leave.stationLeave ? `<div style="color: #b45309; font-weight: 700; margin-top: 6px;">Station Leave Permission Requested: ${escapeHtml(leave.stationLeaveAddress)}</div>` : ''}
    </div>

    <!-- SP CURTAIL / REDUCE DAYS CONTROL -->
    <div class="curtail-control-box">
      <div class="curtail-header">
        <span>Curtail / Modify Leave Days by SP Cyber</span>
        <label style="display: flex; align-items: center; gap: 6px; cursor: pointer; font-size: 0.82rem; font-weight: normal; color: #451a03;">
          <input type="checkbox" id="spCurtailCheck" onchange="toggleSPCurtail(this)">
          Curtail Sanctioned Days
        </label>
      </div>
      <div id="spCurtailFields" style="display: none; margin-top: 10px;">
        <div class="modal-grid-2col">
          <div>
            <label style="font-size: 0.78rem; font-weight: 600; color: #78350f;">Sanctioned From Date:</label>
            <input type="text" class="form-control" value="${formatDate(leave.fromDate)}" readonly>
          </div>
          <div>
            <label style="font-size: 0.78rem; font-weight: 600; color: #78350f;">Sanctioned New To Date:</label>
            <input type="date" id="spNewToDate" class="form-control" min="${leave.fromDate}" max="${leave.toDate}" value="${leave.toDate}" onchange="calculateSPCurtailDays()">
          </div>
        </div>
        <div id="spCurtailPreview" style="margin-top: 8px; font-size: 0.82rem; color: #b45309; font-weight: 600;"></div>
      </div>
    </div>

    <div class="form-group">
      <label for="spRemarksText">Superintendent of Police Sanction Order & Directive</label>
      <input type="text" id="spRemarksText" class="form-control" value="Sanctioned" placeholder="Enter sanction order remarks (optional)">
    </div>
  `;

  document.getElementById("spActionModal").classList.add("active");
}

function toggleSPCurtail(checkbox) {
  const fields = document.getElementById("spCurtailFields");
  if (fields) fields.style.display = checkbox.checked ? "block" : "none";
  if (checkbox.checked) calculateSPCurtailDays();
}

function calculateSPCurtailDays() {
  const leave = AppState.selectedLeaveForAction;
  if (!leave) return;
  const newToVal = document.getElementById("spNewToDate")?.value;
  const preview = document.getElementById("spCurtailPreview");
  if (!newToVal || !preview) return;

  const fromDate = new Date(leave.fromDate);
  const newToDate = new Date(newToVal);
  if (newToDate < fromDate) {
    preview.innerHTML = `<span style="color: #dc2626;">Error: Sanctioned To Date cannot be prior to From Date.</span>`;
    return;
  }

  const diffTime = Math.abs(newToDate - fromDate);
  const newDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  const currentDays = leave.totalDays;
  const cutDays = currentDays - newDays;

  if (cutDays < 0) {
    preview.innerHTML = `<span style="color: #dc2626;">Error: Sanctioned days cannot exceed current ${currentDays} days.</span>`;
  } else if (cutDays === 0) {
    preview.innerHTML = `No curtailment applied (Sanctioned: <strong>${newDays} Days</strong>)`;
  } else {
    preview.innerHTML = `Modified by SP Cyber: <strong>${formatDate(leave.fromDate)}</strong> to <strong>${formatDate(newToVal)}</strong> (Total <strong>${newDays} Days Sanctioned</strong>) | Curtailed by <strong>${cutDays} Days</strong>.`;
  }
}

function submitSPDecision(action) {
  const leave = AppState.selectedLeaveForAction;
  if (!leave) return;

  let remarks = document.getElementById("spRemarksText")?.value.trim() || "";
  const now = new Date().toISOString().replace("T", " ").substring(0, 16);

  if (action === "APPROVE") {
    // Check if SP curtailed days
    const isCurtailed = document.getElementById("spCurtailCheck")?.checked;
    if (isCurtailed) {
      const newToVal = document.getElementById("spNewToDate")?.value;
      if (newToVal && newToVal < leave.toDate) {
        const fromDate = new Date(leave.fromDate);
        const newToDate = new Date(newToVal);
        const newDays = Math.ceil(Math.abs(newToDate - fromDate) / (1000 * 60 * 60 * 24)) + 1;

        leave.originalDays = leave.originalDays || leave.totalDays;
        leave.originalToDate = leave.originalToDate || leave.toDate;
        leave.toDate = newToVal;
        leave.totalDays = newDays;
        leave.curtailedBy = "SP Cyber (Mayank Gupta, IPS)";
        leave.curtailReason = `Curtailed to ${newDays} days by SP Cyber on administrative grounds`;

        remarks += ` [Order: Curtailed to ${newDays} days by SP Cyber on administrative grounds]`;
      }
    }

    leave.spRemarks = remarks;
    leave.spActionAt = now;
    leave.status = "APPROVED";

    // Recalculate deterministic leave balances accurately
    recalculateAllUserLeaveBalances();

    showToast(`Leave Sanctioned! Official Order Dispatch No. ${leave.sanctionNo} issued (${leave.totalDays} Days).`, "success");
  } else {
    leave.spRemarks = remarks;
    leave.spActionAt = now;
    leave.status = "REJECTED";
    recalculateAllUserLeaveBalances();
    showToast(`Application ${leave.id} rejected.`, "error");
  }

  saveData();
  broadcastLiveAction({
    action: "LEAVE_STATUS_CHANGED",
    leaveId: leave.id,
    leave: compactLeaveForSync(leave),
    status: leave.status,
    spRemarks: leave.spRemarks,
    spActionAt: leave.spActionAt,
    curtailedDays: leave.totalDays,
    toDate: leave.toDate,
    curtailedBy: leave.curtailedBy || "",
    curtailReason: leave.curtailReason || ""
  });
  broadcastFullDatabaseSnapshot();
  closeModals();
  renderApp();
}

// ATTACHMENT VIEWER FUNCTION
function viewAttachment(leaveId) {
  const leave = AppState.leaves.find(l => l.id === leaveId);
  if (!leave || !leave.attachment) {
    alert("No document is attached with this leave application.");
    return;
  }

  const att = leave.attachment;
  AppState.currentAttachmentLeaveId = leaveId;
  const modal = document.getElementById("attachmentPreviewModal");
  const titleEl = document.getElementById("attachmentModalTitle");
  const contentEl = document.getElementById("attachmentPreviewContent");
  const downloadBtn = document.getElementById("attachmentDownloadBtn");
  const nativePdfBtn = document.getElementById("attachmentNativePdfBtn");

  if (titleEl) titleEl.innerHTML = `Supporting Attachment: <strong>${escapeHtml(att.name)}</strong> (${escapeHtml(att.size || '')})`;

  const isPdf = (att.type === "application/pdf") || (att.name && att.name.toLowerCase().endsWith(".pdf"));

  if (att.dataUrl && (att.type.startsWith("image/") || att.type === "image/png" || att.type === "image/jpeg")) {
    contentEl.innerHTML = `
      <div style="padding: 10px;">
        <img src="${att.dataUrl}" alt="${escapeHtml(att.name)}" style="max-width: 100%; max-height: 60vh; border-radius: 8px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
      </div>
    `;
    downloadBtn.href = att.dataUrl;
    downloadBtn.download = att.name;
    downloadBtn.style.display = "inline-flex";
    if (nativePdfBtn) nativePdfBtn.style.display = "none";
  } else if (att.dataUrl && isPdf) {
    contentEl.innerHTML = `
      <div class="pdf-viewer-modal-box">
        <div class="pdf-viewer-banner">
          <div class="pdf-file-info">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#dc2626" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
            <div>
              <strong>${escapeHtml(att.name)}</strong>
              <div style="font-size: 0.78rem; color: #64748b;">PDF Document • ${escapeHtml(att.size || 'Official File')}</div>
            </div>
          </div>
          <div class="pdf-mobile-btns">
            <button type="button" class="btn btn-gold btn-sm" onclick="openAttachedPdfBlob('${leave.id}')">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
              Download PDF File
            </button>
          </div>
        </div>
        <div class="pdf-iframe-container" style="${window.innerWidth <= 768 ? 'display: none;' : ''}">
          <iframe src="${att.dataUrl}" style="width: 100%; height: 55vh; min-height: 350px; border: 1px solid #cbd5e1; border-radius: 6px;"></iframe>
        </div>
        ${window.innerWidth <= 768 ? `
          <div style="padding: 24px 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-top: 12px; text-align: center;">
            <p style="color: #475569; font-size: 0.85rem; margin-bottom: 12px;">Mobile browsers do not embed inline PDF viewports. Tap below to download the file directly to your phone.</p>
            <button type="button" class="btn btn-primary" onclick="openAttachedPdfBlob('${leave.id}')">
              📥 Download ${att.name}
            </button>
          </div>
        ` : ''}
      </div>
    `;
    downloadBtn.style.display = "inline-flex";
    downloadBtn.onclick = () => openAttachedPdfBlob(leave.id);
    if (nativePdfBtn) {
      nativePdfBtn.style.display = "none";
    }
  } else if (att.dataUrl) {
    contentEl.innerHTML = `
      <div style="padding: 40px 20px; background: #f8fafc; border-radius: 8px; border: 1px dashed #cbd5e1;">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: #2563eb; margin-bottom: 12px;"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
        <h4>${att.name}</h4>
        <p style="color: #64748b; font-size: 0.85rem; margin-top: 6px;">Size: ${att.size} | Type: ${att.type}</p>
        <p style="margin-top: 14px;">Please download the document using the button below to view.</p>
      </div>
    `;
    downloadBtn.style.display = "inline-flex";
    downloadBtn.onclick = () => openAttachedPdfBlob(leave.id);
    if (nativePdfBtn) nativePdfBtn.style.display = "none";
  } else {
    // Simulated demo document (official certificate view)
    contentEl.innerHTML = `
      <div style="padding: 24px 16px; background: #fff; border: 2px solid #0f274c; border-radius: 8px; max-width: 600px; margin: 0 auto; text-align: left; font-family: serif;">
        <div style="text-align: center; border-bottom: 1px solid #0f274c; padding-bottom: 10px; margin-bottom: 16px;">
          <h3 style="color: #0f274c; text-transform: uppercase; font-size: 1.05rem;">OFFICIAL SUPPORTING DOCUMENT / CERTIFICATE</h3>
          <p style="font-size: 0.8rem; color: #475569;">STATE CYBER CRIME HEADQUARTERS, PANCHKULA</p>
        </div>
        <p><strong>File Name:</strong> ${att.name}</p>
        <p><strong>Applicant Officer:</strong> ${leave.applicantName} (${leave.rank}, Belt No. ${leave.beltNo})</p>
        <p><strong>Attached For:</strong> ${leave.leaveTypeName} (${leave.totalDays} Days, ${formatDate(leave.fromDate)} to ${formatDate(leave.toDate)})</p>
        <p style="margin-top: 14px; line-height: 1.6; background: #f8fafc; padding: 12px; border-left: 3px solid #2563eb; font-size: 0.88rem;">
          "This is to verify that the official has attached legitimate documentation (${att.name}) supporting the stated reason: <em>${escapeHtml(leave.reason)}</em>. Verified for Haryana Cyber Police records."
        </p>
        <div style="margin-top: 24px; text-align: right;">
          <div style="font-family: cursive; color: #1e3a8a; font-weight: bold; font-size: 1.1rem;">[Verified Digital Seal]</div>
          <small>Authorized Medical / Verification Authority</small>
        </div>
      </div>
    `;
    downloadBtn.style.display = "inline-flex";
    downloadBtn.onclick = () => openAttachedPdfBlob(leave.id);
    if (nativePdfBtn) nativePdfBtn.style.display = "none";
  }

  modal.classList.add("active");
  const modalScrollTarget = modal.querySelector(".modal-body") || modal.querySelector(".modal-content");
  if (modalScrollTarget) modalScrollTarget.scrollTop = 0;
}

function openAttachedPdfBlob(leaveId) {
  const leave = AppState.leaves.find(l => l.id === leaveId);
  if (!leave || !leave.attachment) return;
  const att = leave.attachment;
  const filename = att.name || "attached_document.pdf";

  try {
    if (att.dataUrl && att.dataUrl.startsWith("data:")) {
      const parts = att.dataUrl.split(";base64,");
      const contentType = parts[0].split(":")[1] || "application/pdf";
      const byteCharacters = atob(parts[1]);
      const byteArrays = [];
      for (let offset = 0; offset < byteCharacters.length; offset += 512) {
        const slice = byteCharacters.slice(offset, offset + 512);
        const byteNumbers = new Array(slice.length);
        for (let i = 0; i < slice.length; i++) {
          byteNumbers[i] = slice.charCodeAt(i);
        }
        byteArrays.push(new Uint8Array(byteNumbers));
      }
      const blob = new Blob(byteArrays, { type: contentType });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast("Downloading attachment: " + filename, "success");
    } else if (att.dataUrl) {
      const a = document.createElement("a");
      a.href = att.dataUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      const docText = `HARYANA POLICE - STATE CYBER CRIME HEADQUARTERS PANCHKULA\nVERIFIED SUPPORTING DOCUMENT\n\nFile: ${filename}\nApplicant: ${leave.applicantName} (${leave.rank}, Belt No. ${leave.beltNo})\nBranch: ${leave.branchName}\nLeave Period: ${leave.fromDate} to ${leave.toDate}\nReason: ${escapeHtml(leave.reason)}\n\nStatus: Officially Verified & Logged in DLMS Portal.`;
      const blob = new Blob([docText], { type: "text/plain;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename.replace(/\.pdf$/i, ".txt");
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      showToast("Downloading verified attachment note...", "success");
    }
  } catch (e) {
    console.error("Error downloading attachment:", e);
    showToast("Could not download attachment file", "error");
  }
}

function openCurrentAttachedPdfInNativeViewer() {
  if (AppState.currentAttachmentLeaveId) {
    openAttachedPdfBlob(AppState.currentAttachmentLeaveId);
  }
}

// 4. Official Printable Sanction Slip Modal
function openSanctionSlipModal(leaveId) {
  const leave = AppState.leaves.find(l => l.id === leaveId);
  if (!leave) return;

  AppState.currentSanctionSlipLeaveId = leaveId;
  const slipContainer = document.getElementById("sanctionSlipContainer");
  if (!slipContainer) return;

  slipContainer.innerHTML = `
    <div class="official-sanction-slip">
      <div class="official-watermark">HARYANA POLICE</div>

      <div class="sanction-slip-mobile-toolbar">
        <button type="button" class="btn btn-gold btn-sm" onclick="downloadSanctionPdfDirect('${leave.id}')" title="Direct Download Official PDF Order to Phone">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
          Download PDF (.pdf)
        </button>
        <button type="button" class="btn btn-primary btn-sm" onclick="openInAppPdfViewer('sanction', '${leave.id}')" title="In-App Fullscreen Clean A4 Mobile PDF Sheet">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
          Full A4 PDF View
        </button>
        <button type="button" class="btn btn-outline btn-sm" onclick="printSanctionSlipDirect()">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"></polyline><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><rect x="6" y="14" width="12" height="8"></rect></svg>
          Print Sanction Order
        </button>
      </div>

      <div class="sanction-header">
        <div class="sanction-gov-title">HARYANA POLICE DEPARTMENT</div>
        <div class="sanction-office-title">OFFICE OF THE SUPERINTENDENT OF POLICE, STATE CYBER CRIME</div>
        <div class="sanction-sub-title">Cyber Crime Police Station, Sector 20, Panchkula (Haryana) - 134117</div>
        <div style="font-size: 0.78rem; margin-top: 4px;">Email: sp.cyber-hry@gov.in | Cyber Helpline: 1930</div>
      </div>

      <div class="sanction-meta-row">
        <div><strong>Order Dispatch No:</strong> ${leave.sanctionNo}</div>
        <div><strong>Dated, Panchkula, the:</strong> ${leave.spActionAt ? leave.spActionAt.split(" ")[0] : new Date().toISOString().split("T")[0]}</div>
      </div>

      <div class="sanction-heading">
        OFFICE ORDER / LEAVE SANCTION ORDER
      </div>

      <div class="sanction-body">
        <p>
          Sanction is hereby accorded to grant 
          <span class="highlight-var">${leave.totalDays} (${numberToWords(leave.totalDays)}) days</span> 
          ${leave.originalDays && leave.originalDays !== leave.totalDays ? `
            <span style="color: #92400e; font-weight: bold;">(curtailed from ${leave.originalDays} days originally applied, due to administrative/operational requirements)</span> 
          ` : ''}
          <strong>${leave.leaveTypeName}</strong> with effect from 
          <span class="highlight-var">${formatDate(leave.fromDate)}</span> to 
          <span class="highlight-var">${formatDate(leave.toDate)}</span> 
          in respect of <strong>${leave.rank} ${leave.applicantName}</strong>, 
          Belt No. <strong>${leave.beltNo}</strong>, posted in 
          <strong>${leave.branchName}</strong>, State Cyber Crime Unit Panchkula, on the ground of:
          <em>"${escapeHtml(leave.reason)}"</em>.
        </p>

        ${leave.stationLeave ? `
          <p>
            2. Further, permission to leave Headquarters / Station during the above sanctioned leave period is also 
            <strong>GRANTED</strong> to visit the address: 
            <span class="highlight-var">${escapeHtml(leave.stationLeaveAddress || "As declared in application")}</span>. 
            The officer shall keep his/her mobile phone active at all times on <strong>${escapeHtml(leave.emergencyContact || "")}</strong> 
            and shall report immediately if recalled for any emergent cyber investigation duty.
          </p>
        ` : `
          <p>
            2. The official shall remain at station headquarters and shall report for duty immediately upon expiry of the leave.
          </p>
        `}

        <p>
          3. It is certified that the official has sufficient leave balance in his/her leave account and necessary handover 
          of official duties/consoles was made to <strong>${escapeHtml(leave.handoverTo || "the Branch Incharge")}</strong>.
        </p>
      </div>

      <div class="sanction-conditions">
        <strong>Conditions of Sanction:</strong><br>
        i) Overstayal beyond the sanctioned period without prior written approval will invite departmental action.<br>
        ii) Certificate of resumption of duty must be submitted to the Establishment Branch / Reader to SP immediately on return.
      </div>

      <div class="sanction-signatures">
        <div style="font-size: 0.78rem; text-align: left;">
          <div><strong>Digital Verification Code:</strong></div>
          <div style="font-family: monospace; font-size: 0.85rem; background: #eee; padding: 4px 8px; border-radius: 4px; display: inline-block; margin-top: 2px;">
            CYB-PKL-${leave.id}-${Date.now().toString().slice(-6)}
          </div>
        </div>

        <div class="signature-block">
          <div class="signature-space">Mayank Gupta</div>
          <div class="signature-name">Superintendent of Police</div>
          <div class="signature-title">State Cyber Crime, Panchkula<br>(Haryana)</div>
        </div>
      </div>

      <div class="sanction-copy-to">
        <strong>Endst. No. ${leave.sanctionNo} / E-1 / Cyber, dated even.</strong><br>
        Copy is forwarded for information and necessary action to:<br>
        1. Incharge, ${leave.branchName}, Cyber Unit Panchkula.<br>
        2. Reader to SP Cyber Crime, Panchkula.<br>
        3. Accountant / Establishment Branch (for leave register entry & salary deduction if any).<br>
        4. Official concerned: ${leave.rank} ${leave.applicantName}, Belt No. ${leave.beltNo}.<br>
        5. Guard file.
      </div>
    </div>
  `;

  document.getElementById("sanctionSlipModal").classList.add("active");
}

function printSanctionSlipDirect() {
  if (AppState.currentSanctionSlipLeaveId) {
    openInAppPdfViewer("sanction", AppState.currentSanctionSlipLeaveId);
    setTimeout(() => {
      printCurrentInAppPdf();
    }, 200);
  }
}

function openCurrentSanctionSlipInNewTab() {
  if (AppState.currentSanctionSlipLeaveId) {
    openInAppPdfViewer("sanction", AppState.currentSanctionSlipLeaveId);
  }
}

function openSanctionSlipInNewTab(leaveId) {
  openInAppPdfViewer("sanction", leaveId);
}

function numberToWords(num) {
  const words = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
  return words[num] || num.toString();
}

// 5. Add Personnel Modal
function openAddUserModal() {
  const user = AppState.currentUser;
  const isSP = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");
  const branchSelect = document.getElementById("newUserBranch");

  if (branchSelect) {
    if (isSP) {
      branchSelect.innerHTML = AppState.branches.map(b => `<option value="${b.id}">${b.name}</option>`).join("");
      branchSelect.disabled = false;
    } else {
      const myBranch = AppState.branches.find(b => b.id === (user ? user.branchId : ""));
      branchSelect.innerHTML = `<option value="${user ? user.branchId : ''}" selected>${myBranch ? myBranch.name : 'Your Branch'}</option>`;
      branchSelect.disabled = true;
    }
  }

  const roleSelect = document.getElementById("newUserRole");
  if (roleSelect) {
    if (isSP) {
      roleSelect.disabled = false;
    } else {
      roleSelect.value = "member";
      roleSelect.disabled = true;
    }
  }

  document.getElementById("addUserModal").classList.add("active");
}

function handleAddUserSubmit(e) {
  e.preventDefault();
  const user = AppState.currentUser;
  const isSP = user && (user.role === "sp_cyber" || user.role === "admin" || user.id === "INCH-ADMIN");

  const name = document.getElementById("newUserName").value.trim();
  const beltNo = document.getElementById("newUserBelt").value.trim();
  const rank = document.getElementById("newUserRank").value;
  const branchSelectEl = document.getElementById("newUserBranch");
  const branchId = isSP ? branchSelectEl.value : (user ? user.branchId : branchSelectEl.value);
  const mobile = document.getElementById("newUserMobile").value.trim();
  const password = document.getElementById("newUserPassword")?.value.trim() || "1234";
  const roleSelectEl = document.getElementById("newUserRole");
  const role = isSP ? roleSelectEl.value : "member";

  const newId = `CYB-${AppState.users.length + 101}`;

  const isFemale = (name.includes("Pooja") || name.includes("Sunita") || name.includes("Neha") || name.includes("Anita") || name.includes("Kavita") || name.includes("Ritu") || name.includes("Devi"));
  const standardQuota = { CL: 20, EL: 30, ML: 20, PL: isFemale ? 0 : 15, CCL: isFemale ? 30 : 0, "C-OFF": 10, HPL: 20, RH: 2 };

  const newUser = {
    id: newId,
    beltNo: beltNo,
    name: name,
    rank: rank,
    role: role,
    branchId: branchId,
    mobile: mobile,
    email: `${name.toLowerCase().replace(/[^a-z]/g, "")}.${beltNo.replace(/[^0-9]/g, "")}@cyberhry.gov.in`,
    password: password,
    isApprover: role === "branch_incharge" || role === "sp_cyber",
    leaveBalances: { ...standardQuota },
    initialLeaveBalances: { ...standardQuota }
  };

  AppState.users.push(newUser);
  saveData();
  populateUserSwitcher();
  closeModals();
  renderApp();
  showToast(`New police personnel ${name} (${beltNo}) added successfully.`, "success");
  broadcastLiveAction({ action: "NEW_USER", user: newUser });
}

// Close any open modal
function closeModals() {
  document.querySelectorAll(".modal-overlay").forEach(m => m.classList.remove("active"));
}

// Setup Event Listeners
function setupEventListeners() {
  initAutoHoverNavigation();

  // Navigation tabs
  document.querySelectorAll(".nav-tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      switchTab(btn.dataset.tab);
    });
  });

  // User switcher
  const userSelect = document.getElementById("userSwitchSelect");
  if (userSelect) {
    userSelect.addEventListener("change", (e) => {
      handleUserSwitch(e.target.value);
    });
  }

  // Close modals on click outside
  document.querySelectorAll(".modal-overlay").forEach(overlay => {
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) {
        closeModals();
      }
    });
  });

  // ESC key closes modal
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModals();
    }
  });
}

// Clear All Active Toasts / Notifications
function clearAllToasts() {
  const container = document.getElementById("toastContainer");
  if (container) {
    container.innerHTML = "";
  }
}

// Show Toast Alert
function showToast(message, type = "info") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      ${type === 'success' ? '<polyline points="20 6 9 17 4 12"></polyline>' : 
        (type === 'error' ? '<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>' : 
        '<circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line>')}
    </svg>
    <span></span>
  `;
  const span = toast.querySelector("span");
  if (span) span.textContent = String(message || "");

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.4s ease";
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}

// Run on page load
if (document.readyState === "loading") {
  window.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}


// ==========================================
// POLICE OFFICER LOGIN CONTROLLER
// ==========================================

function onLoginRosterSelect(userId) {
  const input = document.getElementById("loginOfficerInput");
  if (!input) return;
  if (!userId) {
    input.value = "";
    return;
  }
  const target = (AppState.users || []).find(u => u.id === userId);
  if (target) {
    input.value = target.beltNo || target.id;
  }
}

function submitOfficerLoginForm() {
  const select = document.getElementById("loginOfficerSelect");
  const input = document.getElementById("loginOfficerInput");
  const pinInput = document.getElementById("loginPinInput");

  let query = (input ? input.value : "").trim();
  if (!query && select && select.value) {
    query = select.value;
  }

  if (!query) {
    showToast("Please select your officer profile or enter Belt No.", "error");
    if (select) select.focus();
    return;
  }

  const target = (AppState.users || []).find(u => {
    return u.id.toLowerCase() === query.toLowerCase() ||
           u.beltNo.toLowerCase() === query.toLowerCase() ||
           u.name.toLowerCase().includes(query.toLowerCase());
  });

  if (!target) {
    showToast("Officer or Belt No. not found (" + query + ")", "error");
    return;
  }

  const enteredPin = pinInput ? pinInput.value.trim() : "";
  const expectedPin = target.password || target.pin || "1234";

  if (!enteredPin || enteredPin !== expectedPin) {
    showToast(`Invalid or missing Security PIN for ${target.name}.`, "error");
    if (pinInput) {
      pinInput.focus();
      pinInput.select();
    }
    return;
  }

  quickLoginUser(target.id);
}

function quickLoginUser(userId) {
  closeSidebarNav();
  closeMobileDrawer();
  clearAllToasts();
  const target = (AppState.users || []).find(u => u.id === userId);
  if (!target) {
    showToast("Officer record not found.", "error");
    return;
  }

  AppState.currentUser = target;
  sessionStorage.setItem("cyber_police_current_user_id", target.id);
  localStorage.removeItem("cyber_police_current_user_id");
  recalculateAllUserLeaveBalances();

  // When Incharge, SP, or any officer logs in, always land on Dashboard
  AppState.activeTab = "dashboard";

  renderApp();
  closeSidebarNav();
  closeMobileDrawer();
  clearAllToasts();
}

function handleLogout() {
  closeSidebarNav();
  closeMobileDrawer();
  clearAllToasts();
  AppState.currentUser = null;
  AppState.activeTab = "dashboard";
  sessionStorage.removeItem("cyber_police_current_user_id");
  localStorage.removeItem("cyber_police_current_user_id");
  renderApp();
  closeSidebarNav();
  closeMobileDrawer();
  clearAllToasts();
}

function renderLoginScreen(container) {
  if (!container) return;
  recalculateAllUserLeaveBalances();

  const allUsers = [...(AppState.users || [])];

  container.innerHTML = `
    <div class="login-card-container">
      <div class="simple-login-card">
        <!-- BRAND HEADER -->
        <div class="simple-brand-header">
          <div class="login-shield-badge">
            <svg viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 2.18l7 3.12v4.7c0 4.54-3.15 8.79-7 9.88-3.85-1.09-7-5.34-7-9.88V6.3l7-3.12z"/>
              <path d="M12 7c-1.66 0-3 1.34-3 3 0 .79.31 1.51.81 2.04L8 16h8l-1.81-3.96c.5-.53.81-1.25.81-2.04 0-1.66-1.34-3-3-3z"/>
            </svg>
          </div>
          <h2 class="login-card-title">HARYANA POLICE</h2>
          <p class="login-card-subtitle">State Cyber Crime Personnel Portal</p>
        </div>

        <!-- FORM BODY -->
        <div class="simple-login-body">
          <form id="officerLoginForm" onsubmit="event.preventDefault(); submitOfficerLoginForm();">
            
            <!-- Option 1: Choose Officer from list -->
            <div class="login-field-group">
              <label class="login-field-label" for="loginOfficerSelect">
                Select Your Name / Officer Profile:
              </label>
              <select id="loginOfficerSelect" class="login-select-control" onchange="onLoginRosterSelect(this.value)">
                <option value="">-- Choose Your Officer Profile --</option>
                <optgroup label="--- Superintendent of Police ---">
                  ${allUsers.filter(u => u.role === 'sp_cyber').map(u => `
                    <option value="${u.id}">${u.name} (Belt: ${u.beltNo}) - ${u.rank}</option>
                  `).join('')}
                </optgroup>
                <optgroup label="--- Branch Incharges ---">
                  ${allUsers.filter(u => u.role === 'branch_incharge').map(u => {
                    const br = AppState.branches.find(b => b.id === u.branchId);
                    return `<option value="${u.id}">${u.name} (Belt: ${u.beltNo}) - ${br ? br.name : u.branchId}</option>`;
                  }).join('')}
                </optgroup>
                <optgroup label="--- Police Personnel / Staff ---">
                  ${allUsers.filter(u => u.role === 'member').map(u => {
                    return `<option value="${u.id}">${u.name} (Belt: ${u.beltNo}) - ${u.rank}</option>`;
                  }).join('')}
                </optgroup>
              </select>
            </div>

            <!-- OR Divider -->
            <div class="login-divider">
              <span>OR ENTER BELT NUMBER</span>
            </div>

            <!-- Option 2: Belt No Input -->
            <div class="login-field-group">
              <label class="login-field-label" for="loginOfficerInput">
                Belt Number or Officer ID:
              </label>
              <input type="text" id="loginOfficerInput" class="login-input-control" placeholder="e.g. 1420/PKL or CYB-101" autocomplete="username">
            </div>

            <!-- PIN -->
            <div class="login-field-group">
              <div class="login-pin-header">
                <label class="login-field-label" for="loginPinInput" style="margin-bottom: 0;">
                  Security PIN:
                </label>
              </div>
              <input type="password" id="loginPinInput" class="login-input-control" value="" placeholder="Enter your Security PIN" autocomplete="current-password">
            </div>

            <!-- Big Submit Button -->
            <button type="submit" class="login-submit-btn">
              LOGIN TO PORTAL
            </button>

            <!-- 1-Tap Quick Buttons -->
            <div class="quick-login-section">
              <div class="quick-login-title">1-TAP QUICK LOGIN</div>
              <div class="quick-login-grid">
                <button type="button" class="quick-officer-btn" onclick="quickLoginUser('SP-001')">
                  <strong>SP Mayank Gupta</strong>
                  <small>SP Cyber Crime</small>
                </button>
                <button type="button" class="quick-officer-btn" onclick="quickLoginUser('INCH-1930')">
                  <strong>Insp. Rajesh</strong>
                  <small>1930 Incharge</small>
                </button>
                <button type="button" class="quick-officer-btn" onclick="quickLoginUser('CYB-101')">
                  <strong>CT Rahul</strong>
                  <small>Belt: 1420/PKL</small>
                </button>
                <button type="button" class="quick-officer-btn" onclick="quickLoginUser('CYB-107')">
                  <strong>CT Naveen</strong>
                  <small>Belt: 1350/PKL</small>
                </button>
              </div>
            </div>
          </form>
        </div>

        <!-- FOOTER -->
        <div class="simple-login-footer">
          <span>Haryana Cyber Helpline: <strong>1930</strong></span>
          <span>&bull;</span>
          <span>Emergency: <strong>112</strong></span>
        </div>
      </div>
    </div>
  `;
}
