const RUN_COLORS = [
  '#1a73e8', // Google Blue
  '#1e8e3e', // Green
  '#9334e6', // Purple
  '#e37400', // Orange
  '#e52592', // Pink
  '#00897b', // Teal
  '#d93025', // Red
  '#3949ab', // Indigo
  '#00acc1', // Cyan
  '#6d4c41', // Brown
];

const state = {
  currentUser: null,
  roles: [],
  allPermissions: [],
  activeView: 'scraper',
  displayMode: 'table',
  mode: 'places',
  activeJobId: null,
  eventSource: null,
  datasetMode: 'places',
  datasetLabel: '',
  items: [],
  filterChip: 'all',
  categoryFilter: '',
  searchText: '',
  activeSidebarGroup: '',
  activeSidebarCategory: '',
  savedRuns: [],
  selectedRunIds: new Set(),
  overlaidRuns: [],
  map: null,
  markersLayer: null,
  overlayAuxLayer: null,
  markerByIndex: new Map(),
  userLocation: null,
  selectedLocation: null,
  pickerMap: null,
  pickerMarker: null,
  pickerCircle: null,
  pickerUserMarker: null,
};

const els = {
  authScreen: document.getElementById('authScreen'),
  consoleApp: document.getElementById('consoleApp'),
  themeToggleBtn: document.getElementById('themeToggleBtn'),
  authThemeToggleBtn: document.getElementById('authThemeToggleBtn'),
  loginForm: document.getElementById('loginForm'),
  loginUsername: document.getElementById('loginUsername'),
  loginPassword: document.getElementById('loginPassword'),
  toggleLoginPwBtn: document.getElementById('toggleLoginPwBtn'),
  loginError: document.getElementById('loginError'),
  loginSubmitBtn: document.getElementById('loginSubmitBtn'),
  currentUserName: document.getElementById('currentUserName'),
  currentUserRole: document.getElementById('currentUserRole'),
  logoutBtn: document.getElementById('logoutBtn'),
  navScraperSection: document.getElementById('navScraperSection'),
  navAdminSection: document.getElementById('navAdminSection'),
  tabUsers: document.getElementById('tabUsers'),
  viewUsers: document.getElementById('viewUsers'),
  iamSubTabs: document.getElementById('iamSubTabs'),
  iamTabUsers: document.getElementById('iamTabUsers'),
  iamTabRoles: document.getElementById('iamTabRoles'),
  iamUsersPane: document.getElementById('iamUsersPane'),
  iamRolesPane: document.getElementById('iamRolesPane'),
  createRolePanel: document.getElementById('createRolePanel'),
  createRoleForm: document.getElementById('createRoleForm'),
  newRoleName: document.getElementById('newRoleName'),
  newRoleDesc: document.getElementById('newRoleDesc'),
  createRolePerms: document.getElementById('createRolePerms'),
  newRoleMaxPlaces: document.getElementById('newRoleMaxPlaces'),
  newRoleMaxReviews: document.getElementById('newRoleMaxReviews'),
  newRoleDailyScrapes: document.getElementById('newRoleDailyScrapes'),
  newRoleDailyStats: document.getElementById('newRoleDailyStats'),
  rolesCardsGrid: document.getElementById('rolesCardsGrid'),
  createUserForm: document.getElementById('createUserForm'),
  newUserUsername: document.getElementById('newUserUsername'),
  newUserDisplayName: document.getElementById('newUserDisplayName'),
  newUserPassword: document.getElementById('newUserPassword'),
  newUserRole: document.getElementById('newUserRole'),
  userFormFeedback: document.getElementById('userFormFeedback'),
  reloadUsersBtn: document.getElementById('reloadUsersBtn'),
  usersTableBody: document.getElementById('usersTableBody'),
  chromeStatus: document.getElementById('chromeStatus'),
  viewScraper: document.getElementById('viewScraper'),
  viewExplorer: document.getElementById('viewExplorer'),
  openHistoryQuickBtn: document.getElementById('openHistoryQuickBtn'),
  goToExplorerBtn: document.getElementById('goToExplorerBtn'),
  newScrapeBtn: document.getElementById('newScrapeBtn'),
  viewLiveResultsBtn: document.getElementById('viewLiveResultsBtn'),
  liveScrapeCountHint: document.getElementById('liveScrapeCountHint'),
  explorerContent: document.getElementById('explorerContent'),
  displayModeSwitch: document.getElementById('displayModeSwitch'),
  modeTableBtn: document.getElementById('modeTableBtn'),
  modeMapBtn: document.getElementById('modeMapBtn'),
  modeSplitBtn: document.getElementById('modeSplitBtn'),
  tableSection: document.getElementById('tableSection'),
  tabPlaces: document.getElementById('tabPlaces'),
  tabReviews: document.getElementById('tabReviews'),
  placesForm: document.getElementById('placesForm'),
  reviewsForm: document.getElementById('reviewsForm'),
  queryInput: document.getElementById('queryInput'),
  maxResultsInput: document.getElementById('maxResultsInput'),
  placesHeadless: document.getElementById('placesHeadless'),
  skipExistingCheckbox: document.getElementById('skipExistingCheckbox'),
  compareUpdatesCheckbox: document.getElementById('compareUpdatesCheckbox'),
  locateMeBtn: document.getElementById('locateMeBtn'),
  locationZoomSelect: document.getElementById('locationZoomSelect'),
  clearLocationBtn: document.getElementById('clearLocationBtn'),
  locationStatusHint: document.getElementById('locationStatusHint'),
  selectedLocationEmpty: document.getElementById('selectedLocationEmpty'),
  selectedLocationInfo: document.getElementById('selectedLocationInfo'),
  selectedLocationSource: document.getElementById('selectedLocationSource'),
  selectedLocationLabel: document.getElementById('selectedLocationLabel'),
  selectedLocationAddress: document.getElementById('selectedLocationAddress'),
  selectedLocationCoords: document.getElementById('selectedLocationCoords'),
  selectedLocationRadius: document.getElementById('selectedLocationRadius'),
  locationPickerPanel: document.getElementById('locationPickerPanel'),
  locationPickerMap: document.getElementById('locationPickerMap'),
  areaStatsStatusBadge: document.getElementById('areaStatsStatusBadge'),
  savedAreaStatsSelect: document.getElementById('savedAreaStatsSelect'),
  refreshAreaStatsBtn: document.getElementById('refreshAreaStatsBtn'),
  areaStatsEmpty: document.getElementById('areaStatsEmpty'),
  areaStatsBody: document.getElementById('areaStatsBody'),
  areaStatPopValue: document.getElementById('areaStatPopValue'),
  areaStatPopMeta: document.getElementById('areaStatPopMeta'),
  areaStatGdpValue: document.getElementById('areaStatGdpValue'),
  areaStatGdpMeta: document.getElementById('areaStatGdpMeta'),
  areaStatCampusValue: document.getElementById('areaStatCampusValue'),
  areaStatCampusMeta: document.getElementById('areaStatCampusMeta'),
  areaStatHousingValue: document.getElementById('areaStatHousingValue'),
  areaStatHousingMeta: document.getElementById('areaStatHousingMeta'),
  areaNarrativeProvider: document.getElementById('areaNarrativeProvider'),
  areaNarrativeText: document.getElementById('areaNarrativeText'),
  areaSourcesList: document.getElementById('areaSourcesList'),
  startPlacesBtn: document.getElementById('startPlacesBtn'),
  stopPlacesBtn: document.getElementById('stopPlacesBtn'),
  placeUrlInput: document.getElementById('placeUrlInput'),
  maxReviewsInput: document.getElementById('maxReviewsInput'),
  sortBySelect: document.getElementById('sortBySelect'),
  reviewsHeadless: document.getElementById('reviewsHeadless'),
  startReviewsBtn: document.getElementById('startReviewsBtn'),
  stopReviewsBtn: document.getElementById('stopReviewsBtn'),
  runnerPanelTitle: document.getElementById('runnerPanelTitle'),
  logDrawer: document.getElementById('logDrawer'),
  jobStateBadge: document.getElementById('jobStateBadge'),
  logOutput: document.getElementById('logOutput'),
  sidebarTabCategories: document.getElementById('sidebarTabCategories'),
  sidebarTabRuns: document.getElementById('sidebarTabRuns'),
  categoriesPane: document.getElementById('categoriesPane'),
  runsPane: document.getElementById('runsPane'),
  openAllSavedBtn: document.getElementById('openAllSavedBtn'),
  dbSummaryMeta: document.getElementById('dbSummaryMeta'),
  dbTotalBadge: document.getElementById('dbTotalBadge'),
  groupsList: document.getElementById('groupsList'),
  categoriesList: document.getElementById('categoriesList'),
  overlayAllRunsBtn: document.getElementById('overlayAllRunsBtn'),
  clearOverlayRunsBtn: document.getElementById('clearOverlayRunsBtn'),
  runsList: document.getElementById('runsList'),
  refreshRunsBtn: document.getElementById('refreshRunsBtn'),
  resultsTitle: document.getElementById('resultsTitle'),
  resultsSubtitle: document.getElementById('resultsSubtitle'),
  exportCsvBtn: document.getElementById('exportCsvBtn'),
  exportJsonBtn: document.getElementById('exportJsonBtn'),
  mapSection: document.getElementById('mapSection'),
  mapCountBadge: document.getElementById('mapCountBadge'),
  mapLegend: document.getElementById('mapLegend'),
  overlayLegendBar: document.getElementById('overlayLegendBar'),
  showMyLocationOnMapBtn: document.getElementById('showMyLocationOnMapBtn'),
  fitMapBtn: document.getElementById('fitMapBtn'),
  resultsMap: document.getElementById('resultsMap'),
  statTotal: document.getElementById('statTotal'),
  statRating: document.getElementById('statRating'),
  statThirdLabel: document.getElementById('statThirdLabel'),
  statThirdValue: document.getElementById('statThirdValue'),
  statFourthLabel: document.getElementById('statFourthLabel'),
  statFourthValue: document.getElementById('statFourthValue'),
  tableSearchInput: document.getElementById('tableSearchInput'),
  categoryFilterSelect: document.getElementById('categoryFilterSelect'),
  filterChips: document.getElementById('filterChips'),
  tableHead: document.getElementById('tableHead'),
  tableBody: document.getElementById('tableBody'),
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  return /[",\r\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function downloadBlob(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function setBadge(text, cls = '') {
  els.jobStateBadge.textContent = text;
  els.jobStateBadge.className = `status-badge ${cls}`.trim();
}

function appendLog(line, reset = false) {
  if (reset) {
    els.logOutput.textContent = line;
  } else {
    els.logOutput.textContent += `\n${line}`;
  }
  els.logOutput.scrollTop = els.logOutput.scrollHeight;
}

function setRunningUi(running) {
  els.startPlacesBtn.disabled = running;
  els.startReviewsBtn.disabled = running;
  els.stopPlacesBtn.classList.toggle('hidden', !running || state.mode !== 'places');
  els.stopReviewsBtn.classList.toggle('hidden', !running || state.mode !== 'reviews');
}

function userHasPermission(perm) {
  return Boolean(state.currentUser?.permissions?.includes(perm));
}

function applyRbacToUi() {
  const user = state.currentUser;
  if (!user) return;

  els.currentUserName.textContent = user.displayName || user.username;
  els.currentUserRole.textContent = (user.roleName || user.role).toUpperCase();
  const roleClass = ['superadmin', 'admin', 'general_user'].includes(user.role) ? `role-${user.role}` : 'role-custom';
  els.currentUserRole.className = `role-badge ${roleClass}`;

  const canScrape = userHasPermission('scrape:run');
  const canSync = userHasPermission('db:sync');
  const canManageUsers = userHasPermission('users:manage') || userHasPermission('roles:manage');

  els.navScraperSection.classList.toggle('hidden', !canScrape);
  els.newScrapeBtn.classList.toggle('hidden', !canScrape);
  els.refreshRunsBtn.classList.toggle('hidden', !canSync);
  els.navAdminSection.classList.toggle('hidden', !canManageUsers);

  // Reflect per-role scrape limits in the form inputs
  const maxPlaces = user.limits?.maxPlacesPerScrape || 0;
  if (maxPlaces > 0) {
    els.maxResultsInput.max = String(maxPlaces);
    if (Number(els.maxResultsInput.value) > maxPlaces) {
      els.maxResultsInput.value = String(maxPlaces);
    }
  } else {
    els.maxResultsInput.max = '200';
  }
  const maxReviews = user.limits?.maxReviewsPerScrape || 0;
  if (maxReviews > 0) {
    els.maxReviewsInput.max = String(maxReviews);
    if (Number(els.maxReviewsInput.value) > maxReviews) {
      els.maxReviewsInput.value = String(maxReviews);
    }
  } else {
    els.maxReviewsInput.max = '300';
  }
}

function showAuthScreen() {
  state.currentUser = null;
  els.consoleApp.classList.add('hidden');
  els.authScreen.classList.remove('hidden');
  els.loginError.classList.add('hidden');
  els.loginPassword.value = '';
  els.loginUsername.focus();
}

function showConsoleForUser(user) {
  state.currentUser = user;
  els.authScreen.classList.add('hidden');
  els.consoleApp.classList.remove('hidden');
  applyRbacToUi();

  loadHealth();
  loadSavedRuns();
  loadCategoriesSidebar();
  loadSavedAreaStatsList();

  if (userHasPermission('scrape:run')) {
    showView('scraper');
    openSavedDatabase({ silentIfEmpty: true, switchToView: false });
  } else {
    openSavedDatabase({ silentIfEmpty: false, switchToView: true });
  }
}

function showView(view) {
  if (view === 'scraper' && !userHasPermission('scrape:run')) {
    view = 'explorer';
  }
  if (view === 'users' && !userHasPermission('users:manage') && !userHasPermission('roles:manage')) {
    view = 'explorer';
  }

  state.activeView = view;
  const isScraper = view === 'scraper';
  const isExplorer = view === 'explorer';
  const isUsers = view === 'users';

  els.viewScraper.classList.toggle('hidden', !isScraper);
  els.viewExplorer.classList.toggle('hidden', !isExplorer);
  els.viewUsers.classList.toggle('hidden', !isUsers);

  els.tabPlaces.classList.toggle('active', isScraper && state.mode === 'places');
  els.tabPlaces.setAttribute('aria-selected', String(isScraper && state.mode === 'places'));
  els.tabReviews.classList.toggle('active', isScraper && state.mode === 'reviews');
  els.tabReviews.setAttribute('aria-selected', String(isScraper && state.mode === 'reviews'));
  els.tabUsers.classList.toggle('active', isUsers);
  els.tabUsers.setAttribute('aria-selected', String(isUsers));

  if (isScraper) {
    els.openAllSavedBtn.classList.remove('active-item');
    if (state.mode === 'places') {
      openLocationPicker();
    }
  } else if (isExplorer) {
    renderTable();
  } else if (isUsers) {
    els.openAllSavedBtn.classList.remove('active-item');
    switchIamTab('users');
    loadIamData();
  }
}

function switchIamTab(tab) {
  const isUsers = tab === 'users';
  els.iamTabUsers.classList.toggle('active', isUsers);
  els.iamTabUsers.setAttribute('aria-selected', String(isUsers));
  els.iamTabRoles.classList.toggle('active', !isUsers);
  els.iamTabRoles.setAttribute('aria-selected', String(!isUsers));
  els.iamUsersPane.classList.toggle('hidden', !isUsers);
  els.iamRolesPane.classList.toggle('hidden', isUsers);
}

function renderRoleOptions(selectedRole = 'general_user', { includeSuperadmin = false } = {}) {
  return state.roles
    .filter((r) => includeSuperadmin || r.id !== 'superadmin')
    .map(
      (r) =>
        `<option value="${escapeHtml(r.id)}" ${r.id === selectedRole ? 'selected' : ''}>${escapeHtml(r.name)}</option>`
    )
    .join('');
}

function renderCreateRolePerms() {
  els.createRolePerms.innerHTML = state.allPermissions
    .map(
      (p) => `
      <label class="checkbox-field" title="${escapeHtml(p.description)}">
        <input type="checkbox" name="perm" value="${escapeHtml(p.id)}" ${['data:read', 'data:export'].includes(p.id) ? 'checked' : ''} />
        <span>${escapeHtml(p.label)}</span>
      </label>
    `
    )
    .join('');
}

function renderRolesCards() {
  const canEditRoles = userHasPermission('roles:manage');
  els.createRolePanel.classList.toggle('hidden', !canEditRoles);
  if (canEditRoles) {
    renderCreateRolePerms();
  }

  els.rolesCardsGrid.innerHTML = state.roles
    .map((role) => {
      const isProtected = role.id === 'superadmin' || role.protected;
      const disabledAttr = !canEditRoles || isProtected ? 'disabled' : '';
      const roleClass = ['superadmin', 'admin', 'general_user'].includes(role.id) ? `role-${role.id}` : 'role-custom';
      const permsSet = new Set(role.permissions || []);

      return `
        <div class="role-card" data-role-card="${escapeHtml(role.id)}">
          <div class="role-card-header">
            <div>
              <div class="role-card-title">
                <h3>${escapeHtml(role.name)}</h3>
                <span class="role-badge ${roleClass}">${escapeHtml(role.id)}</span>
                ${isProtected ? '<span class="protected-tag">🔒 Protected · All Access</span>' : ''}
              </div>
              <p class="role-desc">${escapeHtml(role.description || 'Custom role')}</p>
            </div>
          </div>

          <div class="role-editor-block">
            <div class="role-editor-label">Permissions</div>
            <div class="perms-grid">
              ${state.allPermissions
                .map(
                  (p) => `
                <label class="checkbox-field" title="${escapeHtml(p.description)}">
                  <input type="checkbox" data-role-perm="${escapeHtml(p.id)}" ${permsSet.has(p.id) ? 'checked' : ''} ${disabledAttr} />
                  <span>${escapeHtml(p.label)}</span>
                </label>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="role-editor-block">
            <div class="role-editor-label">Limits (0 = Unlimited)</div>
            <div class="limits-grid">
              <div class="field-group">
                <label>Max Places</label>
                <input type="number" min="0" data-role-limit="maxPlacesPerScrape" value="${role.limits?.maxPlacesPerScrape ?? 0}" ${disabledAttr} />
              </div>
              <div class="field-group">
                <label>Max Reviews</label>
                <input type="number" min="0" data-role-limit="maxReviewsPerScrape" value="${role.limits?.maxReviewsPerScrape ?? 0}" ${disabledAttr} />
              </div>
              <div class="field-group">
                <label>Daily Scrapes</label>
                <input type="number" min="0" data-role-limit="dailyScrapeLimit" value="${role.limits?.dailyScrapeLimit ?? 0}" ${disabledAttr} />
              </div>
              <div class="field-group">
                <label>Daily Stats</label>
                <input type="number" min="0" data-role-limit="dailyAreaStatsLimit" value="${role.limits?.dailyAreaStatsLimit ?? 0}" ${disabledAttr} />
              </div>
            </div>
          </div>

          ${
            canEditRoles && !isProtected
              ? `<div class="role-card-actions">
                  ${!role.system ? `<button type="button" class="btn btn-text btn-sm" data-delete-role="${escapeHtml(role.id)}">Delete Role</button>` : ''}
                  <button type="button" class="btn btn-primary btn-sm" data-save-role="${escapeHtml(role.id)}">Save Changes</button>
                </div>`
              : ''
          }
        </div>
      `;
    })
    .join('');
}

async function loadIamData() {
  const isSuperadmin = state.currentUser?.role === 'superadmin';
  try {
    const rolesRes = await fetch('/api/roles');
    if (rolesRes.ok) {
      const rData = await rolesRes.json();
      state.roles = rData.roles || [];
      state.allPermissions = rData.allPermissions || [];
      els.newUserRole.innerHTML = renderRoleOptions('general_user', { includeSuperadmin: isSuperadmin });
      renderRolesCards();
    }
  } catch {
    // Ignore
  }
  await loadUsersTable();
}

async function loadUsersTable() {
  if (!userHasPermission('users:manage')) return;
  const actingIsSuperadmin = state.currentUser?.role === 'superadmin';
  try {
    const res = await fetch('/api/users');
    if (!res.ok) return;
    const data = await res.json();
    if (data.roles) state.roles = data.roles;
    const users = data.users || [];

    els.usersTableBody.innerHTML = users
      .map((u) => {
        const isSelf = u.id === state.currentUser?.id;
        const targetIsSuperadmin = u.role === 'superadmin';
        const lockedForActing = targetIsSuperadmin && !actingIsSuperadmin;
        const scrapeLimit = u.limits?.dailyScrapeLimit || 0;
        const scrapeUsed = u.usageToday?.scrapes || 0;
        const usageLabel = scrapeLimit > 0 ? `${scrapeUsed} / ${scrapeLimit} scrapes` : `${scrapeUsed} scrapes (∞)`;

        return `
          <tr>
            <td><strong>${escapeHtml(u.username)}</strong>${isSelf ? ' <span class="cell-sub">(You)</span>' : ''}</td>
            <td>${escapeHtml(u.displayName)}</td>
            <td>
              <select class="inline-role-select" data-user-role="${escapeHtml(u.id)}" ${isSelf || lockedForActing ? 'disabled' : ''}>
                ${renderRoleOptions(u.role, { includeSuperadmin: actingIsSuperadmin || targetIsSuperadmin })}
              </select>
            </td>
            <td><span class="cell-sub">${escapeHtml(usageLabel)}</span></td>
            <td>
              <span class="status-badge ${u.active ? 'done' : 'error'}">${u.active ? 'Active' : 'Disabled'}</span>
            </td>
            <td>${u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}</td>
            <td>
              <div class="row-actions">
                ${
                  lockedForActing
                    ? '<span class="protected-tag">🔒 Protected</span>'
                    : `<button type="button" class="btn btn-outlined btn-sm" data-reset-pw="${escapeHtml(u.id)}">Reset PW</button>
                       ${
                         !isSelf
                           ? `<button type="button" class="btn btn-outlined btn-sm" data-toggle-active="${escapeHtml(u.id)}" data-next-active="${String(!u.active)}">${u.active ? 'Disable' : 'Enable'}</button>
                              <button type="button" class="btn btn-text btn-sm" data-delete-user="${escapeHtml(u.id)}">Delete</button>`
                           : ''
                       }`
                }
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  } catch {
    els.usersTableBody.innerHTML = '<tr><td class="empty-cell" colspan="7">Failed to load users.</td></tr>';
  }
}

function showUserFeedback(message, isError = false) {
  els.userFormFeedback.textContent = message;
  els.userFormFeedback.className = `form-feedback ${isError ? 'error' : ''}`.trim();
  els.userFormFeedback.classList.remove('hidden');
}

function setDisplayMode(mode, { autoFit = true } = {}) {
  state.displayMode = mode;
  els.explorerContent.className = `explorer-content mode-${mode}`;

  for (const btn of [els.modeTableBtn, els.modeMapBtn, els.modeSplitBtn]) {
    const active = btn.dataset.display === mode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  }

  renderMap(getFilteredItems(), { autoFit });
}

function switchTab(mode) {
  state.mode = mode;
  els.placesForm.classList.toggle('hidden', mode !== 'places');
  els.reviewsForm.classList.toggle('hidden', mode !== 'reviews');
  if (els.runnerPanelTitle) {
    els.runnerPanelTitle.textContent = mode === 'places' ? 'New Places & Leads Scrape' : 'Scrape Place Reviews';
  }
  showView('scraper');
  if (state.activeJobId) {
    setRunningUi(true);
  }
}

function getFilteredItems() {
  const q = state.searchText.trim().toLowerCase();
  return state.items.filter((item) => {
    if (state.datasetMode === 'places') {
      if (state.categoryFilter) {
        const itemCat = item.autoCategory || item.category || 'Uncategorized';
        if (itemCat !== state.categoryFilter) return false;
      }
      if (state.filterChip === 'no-website' && item.website) return false;
      if (state.filterChip === 'low-rating' && (item.rating === null || item.rating >= 4.0)) return false;
      if (state.filterChip === 'has-phone' && !item.phone) return false;
      if (state.filterChip === 'updated' && item.changeStatus !== 'updated') return false;
    } else {
      if (state.filterChip === 'low-rating' && (item.rating === null || item.rating > 2)) return false;
    }

    if (!q) return true;
    return Object.values(item).some((val) => String(val ?? '').toLowerCase().includes(q));
  });
}

function renderCategorySelect() {
  const showSelect = state.datasetMode === 'places' && state.items.length > 0;
  els.categoryFilterSelect.classList.toggle('hidden', !showSelect);
  if (!showSelect) return;

  const counts = new Map();
  for (const item of state.items) {
    const cat = item.autoCategory || item.category || 'Uncategorized';
    counts.set(cat, (counts.get(cat) || 0) + 1);
  }
  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

  const current = state.categoryFilter;
  els.categoryFilterSelect.innerHTML = [
    `<option value="">All Categories (${state.items.length})</option>`,
    ...sorted.map(
      ([name, count]) =>
        `<option value="${escapeHtml(name)}" ${name === current ? 'selected' : ''}>${escapeHtml(name)} (${count})</option>`
    ),
  ].join('');
}

function renderFilterChips() {
  if (state.datasetMode === 'places') {
    els.filterChips.innerHTML = `
      <button type="button" class="chip ${state.filterChip === 'all' ? 'active' : ''}" data-filter="all">All</button>
      <button type="button" class="chip ${state.filterChip === 'updated' ? 'active' : ''}" data-filter="updated">Updated</button>
      <button type="button" class="chip ${state.filterChip === 'no-website' ? 'active' : ''}" data-filter="no-website">No Website</button>
      <button type="button" class="chip ${state.filterChip === 'low-rating' ? 'active' : ''}" data-filter="low-rating">Rating &lt; 4.0</button>
      <button type="button" class="chip ${state.filterChip === 'has-phone' ? 'active' : ''}" data-filter="has-phone">Has Phone</button>
    `;
  } else {
    els.filterChips.innerHTML = `
      <button type="button" class="chip ${state.filterChip === 'all' ? 'active' : ''}" data-filter="all">All Reviews</button>
      <button type="button" class="chip ${state.filterChip === 'low-rating' ? 'active' : ''}" data-filter="low-rating">1–2 Stars</button>
    `;
  }
}

function renderStats(filtered) {
  els.statTotal.textContent = String(filtered.length);

  const rated = filtered.filter((x) => typeof x.rating === 'number');
  const avg = rated.length ? (rated.reduce((sum, x) => sum + x.rating, 0) / rated.length).toFixed(2) : '—';
  els.statRating.textContent = avg === '—' ? '—' : `${avg} ★`;

  if (state.datasetMode === 'places') {
    els.statThirdLabel.textContent = 'No Website';
    els.statThirdValue.textContent = String(filtered.filter((x) => !x.website).length);
    els.statFourthLabel.textContent = 'With Phone';
    els.statFourthValue.textContent = String(filtered.filter((x) => Boolean(x.phone)).length);
  } else {
    els.statThirdLabel.textContent = '1–2 Star Reviews';
    els.statThirdValue.textContent = String(filtered.filter((x) => typeof x.rating === 'number' && x.rating <= 2).length);
    els.statFourthLabel.textContent = 'With Owner Reply';
    els.statFourthValue.textContent = String(filtered.filter((x) => Boolean(x.ownerResponse)).length);
  }
}

function hasValidCoords(item) {
  return typeof item?.latitude === 'number' && Number.isFinite(item.latitude) && typeof item?.longitude === 'number' && Number.isFinite(item.longitude);
}

function getRunColor(index) {
  return RUN_COLORS[index % RUN_COLORS.length];
}

function createUserLocationIcon() {
  return window.L.divIcon({
    className: '',
    html: '<div class="user-loc-dot"></div>',
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function ensureMap() {
  if (state.map || typeof window.L === 'undefined') return state.map;
  state.map = window.L.map(els.resultsMap, {
    scrollWheelZoom: true,
  }).setView([0, 0], 2);

  window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(state.map);

  state.overlayAuxLayer = window.L.layerGroup().addTo(state.map);
  state.markersLayer = window.L.layerGroup().addTo(state.map);
  return state.map;
}

function fitMapToMarkers() {
  if (!state.map) return;
  const latLngs = Array.from(state.markerByIndex.values()).map((marker) => marker.getLatLng());
  if (state.userLocation && latLngs.length === 0) {
    state.map.setView([state.userLocation.latitude, state.userLocation.longitude], 14);
    return;
  }
  if (latLngs.length === 0) return;
  if (latLngs.length === 1) {
    state.map.setView(latLngs[0], 15);
  } else {
    state.map.fitBounds(window.L.latLngBounds(latLngs), { padding: [36, 36], maxZoom: 15 });
  }
}

function renderOverlayLegend() {
  const isMultiOverlay = state.overlaidRuns.length > 0;
  els.overlayLegendBar.classList.toggle('hidden', !isMultiOverlay);
  if (!isMultiOverlay) {
    els.overlayLegendBar.innerHTML = '';
    return;
  }

  els.overlayLegendBar.innerHTML = state.overlaidRuns
    .map(
      (run) => `
      <span class="overlay-layer-chip">
        <span class="run-color-dot" style="background:${escapeHtml(run.color)}"></span>
        <span>${escapeHtml(run.label)} (${run.items.length})</span>
        <button type="button" class="overlay-layer-remove" data-remove-run="${escapeHtml(run.id)}" title="Remove from map">&times;</button>
      </span>
    `
    )
    .join('');
}

function renderAuxMapLayers() {
  if (!state.overlayAuxLayer || typeof window.L === 'undefined') return;
  state.overlayAuxLayer.clearLayers();

  // 1. Show target scrape area circles for overlaid runs or active selection
  const targetLocations = [];
  for (const run of state.overlaidRuns) {
    if (run.meta?.location && hasValidCoords(run.meta.location)) {
      targetLocations.push({ ...run.meta.location, color: run.color, runLabel: run.label });
    }
  }
  if (targetLocations.length === 0 && state.selectedLocation && hasValidCoords(state.selectedLocation)) {
    targetLocations.push({ ...state.selectedLocation, color: '#1a73e8', runLabel: state.selectedLocation.label || 'Target area' });
  }

  for (const loc of targetLocations) {
    const radius = ZOOM_RADIUS_METERS[Number(loc.zoom) || 14] || 5000;
    window.L.circle([loc.latitude, loc.longitude], {
      radius,
      color: loc.color || '#1a73e8',
      fillColor: loc.color || '#1a73e8',
      fillOpacity: 0.08,
      weight: 1.5,
      dashArray: '5, 5',
    })
      .bindTooltip(`Scrape area: ${loc.runLabel || loc.label || ''}`)
      .addTo(state.overlayAuxLayer);
  }

  // 2. Show user's current GPS location dot on the map
  if (state.userLocation && hasValidCoords(state.userLocation)) {
    window.L.marker([state.userLocation.latitude, state.userLocation.longitude], {
      icon: createUserLocationIcon(),
      zIndexOffset: 1000,
    })
      .bindPopup(
        `<div class="map-popup"><strong>Your Current Location</strong><div class="popup-meta">${state.userLocation.latitude.toFixed(5)}, ${state.userLocation.longitude.toFixed(5)}</div></div>`
      )
      .bindTooltip('Your Location', { direction: 'top', offset: [0, -10] })
      .addTo(state.overlayAuxLayer);
  }
}

function renderMap(filtered, { autoFit = true } = {}) {
  const geoItems = state.datasetMode === 'places'
    ? filtered.map((item, idx) => ({ item, idx })).filter(({ item }) => hasValidCoords(item))
    : [];

  const canShowMap = state.datasetMode === 'places' && (geoItems.length > 0 || Boolean(state.userLocation));
  els.displayModeSwitch.classList.toggle('hidden', !canShowMap);
  els.mapCountBadge.textContent = `${geoItems.length} pinned`;

  const effectiveMode = canShowMap ? state.displayMode : 'table';
  const showMap = canShowMap && (effectiveMode === 'map' || effectiveMode === 'split');
  const showTable = !canShowMap || effectiveMode === 'table' || effectiveMode === 'split';

  els.explorerContent.className = `explorer-content mode-${effectiveMode}`;
  els.mapSection.classList.toggle('hidden', !showMap);
  els.tableSection.classList.toggle('hidden', !showTable);

  renderOverlayLegend();

  if (!showMap || state.activeView !== 'explorer') return;

  const map = ensureMap();
  if (!map || !state.markersLayer) return;

  state.markersLayer.clearLayers();
  state.markerByIndex.clear();
  renderAuxMapLayers();

  const isMultiOverlay = state.overlaidRuns.length > 0;

  for (const { item, idx } of geoItems) {
    const pinStyle = isMultiOverlay && item._runColor ? `style="background:${escapeHtml(item._runColor)}"` : '';
    const pinClass = isMultiOverlay ? 'map-pin' : `map-pin ${item.website ? '' : 'no-website'}`;
    const icon = window.L.divIcon({
      className: '',
      html: `<div class="${pinClass}" ${pinStyle}><span>${idx + 1}</span></div>`,
      iconSize: [28, 28],
      iconAnchor: [14, 28],
      popupAnchor: [0, -28],
    });

    const popupHtml = `
      <div class="map-popup">
        <strong>${escapeHtml(item.name || 'Unnamed place')}</strong>
        <div class="popup-meta">
          ${escapeHtml(item.autoCategory || item.category || 'Business')}
          ${item.rating !== null ? ` · ${item.rating} ★` : ''}${item.reviewCount !== null ? ` (${item.reviewCount})` : ''}
        </div>
        ${item._runLabel ? `<div class="popup-row">🗂️ Run: <strong>${escapeHtml(item._runLabel)}</strong></div>` : ''}
        ${item.address ? `<div class="popup-row">📍 ${escapeHtml(item.address)}</div>` : ''}
        ${item.phone ? `<div class="popup-row">📞 <a href="tel:${escapeHtml(item.phone)}">${escapeHtml(item.phone)}</a></div>` : ''}
        ${item.website ? `<div class="popup-row">🌐 <a href="${escapeHtml(item.website)}" target="_blank" rel="noopener">${escapeHtml(item.website.replace(/^https?:\/\//, '').slice(0, 36))}</a></div>` : '<div class="popup-row"><span class="pill-warn">No website</span></div>'}
        ${item.placeUrl ? `<div class="popup-row"><a href="${escapeHtml(item.placeUrl)}" target="_blank" rel="noopener">Open in Google Maps ↗</a></div>` : ''}
      </div>
    `;

    const marker = window.L.marker([item.latitude, item.longitude], { icon }).bindPopup(popupHtml);
    marker.addTo(state.markersLayer);
    state.markerByIndex.set(idx, marker);
  }

  requestAnimationFrame(() => {
    map.invalidateSize();
    if (autoFit) fitMapToMarkers();
  });
}

function renderTable() {
  renderFilterChips();
  renderCategorySelect();
  const filtered = getFilteredItems();
  renderStats(filtered);
  renderMap(filtered);

  const hasData = filtered.length > 0;
  els.exportCsvBtn.disabled = !hasData;
  els.exportJsonBtn.disabled = !hasData;

  if (state.datasetMode === 'places') {
    els.tableHead.innerHTML = `
      <tr>
        <th>#</th>
        <th>Business</th>
        <th>Category</th>
        <th>Rating</th>
        <th>Phone</th>
        <th>Website</th>
        <th>Address</th>
        <th>Actions</th>
      </tr>
    `;

    if (!hasData) {
      els.tableBody.innerHTML = `<tr><td class="empty-cell" colspan="8">No matching places.</td></tr>`;
      return;
    }

    els.tableBody.innerHTML = filtered
      .map(
        (item, idx) => {
          let statusBadge = '';
          let diffHtml = '';
          if (item.changeStatus === 'updated' && Array.isArray(item.lastChanges) && item.lastChanges.length > 0) {
            statusBadge = `<span class="diff-badge status-updated">Updated (${item.lastChanges.length})</span>`;
            const diffText = item.lastChanges
              .slice(0, 3)
              .map((c) => `${escapeHtml(c.field)}: ${escapeHtml(c.oldValue || '—')} → ${escapeHtml(c.newValue || '—')}`)
              .join(' · ');
            diffHtml = `<span class="diff-detail-list">↻ ${diffText}</span>`;
          } else if (item.changeStatus === 'cached' || item.reusedFromCache) {
            statusBadge = '<span class="diff-badge status-cached">Cached</span>';
          }

          return `
        <tr>
          <td>${idx + 1}</td>
          <td>
            <strong>${escapeHtml(item.name)}</strong>${statusBadge}
            ${diffHtml}
            ${item.placeUrl ? `<div><a href="${escapeHtml(item.placeUrl)}" target="_blank" rel="noopener">Open in Maps ↗</a></div>` : ''}
          </td>
          <td>
            ${escapeHtml(item.autoCategory || item.category || 'Uncategorized')}
            ${item.autoGroup ? `<span class="cat-subtag">${escapeHtml(item.autoGroup)}</span>` : ''}
          </td>
          <td>${item.rating !== null ? `${item.rating} ★` : '—'}${item.reviewCount !== null ? ` <span class="cell-sub">(${item.reviewCount})</span>` : ''}</td>
          <td>${item.phone ? `<a href="tel:${escapeHtml(item.phone)}">${escapeHtml(item.phone)}</a>` : '—'}</td>
          <td>${item.website ? `<a href="${escapeHtml(item.website)}" target="_blank" rel="noopener">${escapeHtml(item.website.replace(/^https?:\/\//, '').slice(0, 32))}</a>` : '<span class="pill-warn">No website</span>'}</td>
          <td>${escapeHtml(item.address || '—')}</td>
          <td>
            <div class="row-actions">
              ${hasValidCoords(item) ? `<button type="button" class="btn btn-outlined btn-sm locate-map-btn" data-index="${idx}" title="Preview on map">Map</button>` : ''}
              ${item.placeUrl && userHasPermission('scrape:run') ? `<button type="button" class="btn btn-outlined btn-sm scrape-reviews-btn" data-url="${escapeHtml(item.placeUrl)}">Reviews</button>` : ''}
            </div>
          </td>
        </tr>
      `;
        }
      )
      .join('');
  } else {
    els.tableHead.innerHTML = `
      <tr>
        <th>#</th>
        <th>Author</th>
        <th>Rating</th>
        <th>Date</th>
        <th>Review</th>
        <th>Owner Reply</th>
      </tr>
    `;

    if (!hasData) {
      els.tableBody.innerHTML = `<tr><td class="empty-cell" colspan="6">No matching reviews.</td></tr>`;
      return;
    }

    els.tableBody.innerHTML = filtered
      .map(
        (item, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td><strong>${escapeHtml(item.author || 'Anonymous')}</strong></td>
          <td>${item.rating !== null ? `${item.rating} ★` : '—'}</td>
          <td>${escapeHtml(item.date || '—')}</td>
          <td>${escapeHtml(item.text || '—')}</td>
          <td>${escapeHtml(item.ownerResponse || '—')}</td>
        </tr>
      `
      )
      .join('');
  }
}

async function loadHealth() {
  try {
    const res = await fetch('/api/health');
    const data = await res.json();
    if (data.chromeFound) {
      els.chromeStatus.className = 'status-pill ok';
      els.chromeStatus.innerHTML = `<span class="dot"></span><span>Local Chrome Ready</span>`;
    } else {
      els.chromeStatus.className = 'status-pill error';
      els.chromeStatus.innerHTML = `<span class="dot"></span><span>Chrome Not Found (set CHROME_PATH)</span>`;
    }
  } catch {
    els.chromeStatus.className = 'status-pill error';
    els.chromeStatus.innerHTML = `<span class="dot"></span><span>Server Offline</span>`;
  }
}

function renderRunsList() {
  const runs = state.savedRuns || [];
  if (runs.length === 0) {
    els.runsList.innerHTML = '<p class="empty-hint">No saved runs yet.</p>';
    return;
  }

  els.runsList.innerHTML = runs
    .map((run, idx) => {
      const color = getRunColor(idx);
      const isPlaces = run.mode === 'places';
      const checked = state.selectedRunIds.has(run.id);
      return `
        <div class="history-run-row ${checked ? 'selected-run' : ''}">
          ${
            isPlaces
              ? `<input type="checkbox" class="history-run-check" data-check-run="${escapeHtml(run.id)}" ${checked ? 'checked' : ''} aria-label="Overlay ${escapeHtml(run.label)} on map" />
                 <span class="run-color-dot" style="background:${color}"></span>`
              : `<span class="run-color-dot" style="background:var(--text-secondary)"></span>`
          }
          <button type="button" class="history-run-btn" data-run-id="${escapeHtml(run.id)}">
            <span class="nav-item-text">
              <span class="nav-label">${escapeHtml(run.label)}</span>
              <span class="nav-sub">${escapeHtml(run.mode)}${run.ownerUsername ? ` · @${escapeHtml(run.ownerUsername)}` : ''} · ${run.createdAt ? new Date(run.createdAt).toLocaleDateString() : ''}</span>
            </span>
            <span class="count-pill">${run.count}</span>
          </button>
        </div>
      `;
    })
    .join('');
}

async function loadSavedRuns() {
  try {
    const res = await fetch('/api/runs');
    const data = await res.json();
    state.savedRuns = data.runs || [];
    const placesRunCount = state.savedRuns.filter((r) => r.mode === 'places').length;
    els.sidebarTabRuns.textContent = placesRunCount > 0 ? `History (${placesRunCount})` : 'History';
    renderRunsList();
  } catch {
    els.runsList.innerHTML = '<p class="empty-hint">Failed to load saved runs.</p>';
  }
}

async function loadOverlaidRuns({ displayMode = 'map' } = {}) {
  const ids = Array.from(state.selectedRunIds);
  if (ids.length === 0) {
    state.overlaidRuns = [];
    renderRunsList();
    renderOverlayLegend();
    return;
  }

  const fetched = await Promise.all(
    ids.map(async (id) => {
      const res = await fetch(`/api/runs/${encodeURIComponent(id)}`);
      if (!res.ok) return null;
      return res.json();
    })
  );

  const validRuns = fetched.filter((r) => r && r.mode === 'places');
  const runIndexMap = new Map(state.savedRuns.map((r, idx) => [r.id, idx]));

  state.overlaidRuns = validRuns.map((run) => {
    const color = getRunColor(runIndexMap.get(run.id) ?? 0);
    return {
      ...run,
      color,
    };
  });

  const combinedItems = [];
  for (const run of state.overlaidRuns) {
    for (const item of run.items || []) {
      combinedItems.push({
        ...item,
        _runId: run.id,
        _runLabel: run.label,
        _runColor: run.color,
      });
    }
  }

  state.activeSidebarGroup = '';
  state.activeSidebarCategory = '';
  state.datasetMode = 'places';
  state.datasetLabel = `${state.overlaidRuns.length} Overlaid Scrapes`;
  state.items = combinedItems;
  state.filterChip = 'all';
  state.categoryFilter = '';

  els.resultsTitle.textContent =
    state.overlaidRuns.length === 1
      ? `Scrape History: ${state.overlaidRuns[0].label}`
      : `Combined Map Overlay (${state.overlaidRuns.length} Scrapes)`;
  els.resultsSubtitle.textContent = `Stacking ${combinedItems.length} locations from ${state.overlaidRuns.length} scrape run(s) on one unified map.`;

  renderRunsList();
  showView('explorer');
  setDisplayMode(displayMode);
}

async function loadCategoriesSidebar() {
  try {
    const res = await fetch('/api/categories');
    const data = await res.json();
    const categories = data.categories || [];
    const groups = data.groups || [];
    const total = data.total || 0;

    els.dbTotalBadge.textContent = String(total);
    els.dbSummaryMeta.textContent = `${categories.length} categories · ${groups.length} groups`;
    els.openAllSavedBtn.classList.toggle(
      'active-item',
      state.activeView === 'explorer' && !state.activeSidebarGroup && !state.activeSidebarCategory
    );

    if (groups.length === 0) {
      els.groupsList.innerHTML = '<span class="nav-sub" style="padding:4px 10px">No groups yet.</span>';
    } else {
      els.groupsList.innerHTML = groups
        .map(
          (g) => `
          <button type="button" class="cat-pill ${state.activeSidebarGroup === g.name ? 'active' : ''}" data-group="${escapeHtml(g.name)}">
            <span class="nav-label">${escapeHtml(g.name)}</span>
            <span class="count-pill">${g.count}</span>
          </button>
        `
        )
        .join('');
    }

    if (categories.length === 0) {
      els.categoriesList.innerHTML = '<p class="empty-hint">No categories yet.</p>';
    } else {
      els.categoriesList.innerHTML = categories
        .map(
          (c) => `
          <button type="button" class="nav-item ${state.activeSidebarCategory === c.name ? 'active-item' : ''}" data-category="${escapeHtml(c.name)}">
            <span class="nav-item-text">
              <span class="nav-label">${escapeHtml(c.name)}</span>
              <span class="nav-sub">${escapeHtml(c.group)}</span>
            </span>
            <span class="count-pill">${c.count}</span>
          </button>
        `
        )
        .join('');
    }
  } catch {
    els.dbSummaryMeta.textContent = 'Failed to load database';
  }
}

async function openSavedDatabase({ group = '', category = '', silentIfEmpty = false, switchToView = true } = {}) {
  const params = new URLSearchParams();
  if (group) params.set('group', group);
  if (category) params.set('category', category);
  const res = await fetch(`/api/places?${params.toString()}`);
  if (!res.ok) return;
  const data = await res.json();

  if (silentIfEmpty && data.totalAll === 0) return;

  state.activeSidebarGroup = group;
  state.activeSidebarCategory = category;
  state.selectedRunIds.clear();
  state.overlaidRuns = [];
  renderRunsList();
  state.datasetMode = 'places';
  state.items = data.items || [];
  state.filterChip = 'all';
  state.categoryFilter = '';

  const label = category || group || 'All Saved Places';
  state.datasetLabel = label;
  els.resultsTitle.textContent = `Saved Database: ${label}`;
  els.resultsSubtitle.textContent = `Showing ${state.items.length} of ${data.totalAll} unique saved places (instant local filter — no re-scraping needed).`;
  if (switchToView) {
    showView('explorer');
  } else {
    renderTable();
  }
  loadCategoriesSidebar();
}

function switchSidebarTab(tab) {
  const isCat = tab === 'categories';
  els.sidebarTabCategories.classList.toggle('active', isCat);
  els.sidebarTabCategories.setAttribute('aria-selected', String(isCat));
  els.sidebarTabRuns.classList.toggle('active', !isCat);
  els.sidebarTabRuns.setAttribute('aria-selected', String(!isCat));
  els.categoriesPane.classList.toggle('hidden', !isCat);
  els.runsPane.classList.toggle('hidden', isCat);
}

async function openSavedRun(id) {
  const res = await fetch(`/api/runs/${encodeURIComponent(id)}`);
  if (!res.ok) return;
  const run = await res.json();
  if (run.mode === 'places') {
    state.selectedRunIds = new Set([run.id]);
    await loadOverlaidRuns({ displayMode: 'split' });
    return;
  }
  state.activeSidebarGroup = '';
  state.activeSidebarCategory = '';
  state.selectedRunIds.clear();
  state.overlaidRuns = [];
  renderRunsList();
  state.datasetMode = run.mode || 'reviews';
  state.datasetLabel = run.label || run.id;
  state.items = run.items || [];
  state.filterChip = 'all';
  state.categoryFilter = '';
  els.resultsTitle.textContent = `Run Results: ${state.datasetLabel}`;
  els.resultsSubtitle.textContent = `Loaded saved ${state.datasetMode} run (${state.items.length} items).`;
  showView('explorer');
  setDisplayMode('table');
}

function connectJobStream(jobId, mode, label) {
  if (state.eventSource) {
    state.eventSource.close();
  }
  state.activeJobId = jobId;
  state.datasetMode = mode;
  state.datasetLabel = label;
  state.items = [];
  state.filterChip = 'all';
  state.categoryFilter = '';
  els.resultsTitle.textContent = `Results: ${label}`;
  els.resultsSubtitle.textContent = 'Streaming live results...';
  els.liveScrapeCountHint.textContent = '0 scraped';
  els.viewLiveResultsBtn.classList.add('hidden');
  renderTable();
  setRunningUi(true);
  setBadge('Running', 'running');
  appendLog(`Job ${jobId.slice(0, 8)} started...`, true);

  const es = new EventSource(`/api/jobs/${encodeURIComponent(jobId)}/stream`);
  state.eventSource = es;

  es.addEventListener('progress', (event) => {
    const data = JSON.parse(event.data);
    appendLog(`[${new Date(data.ts).toLocaleTimeString()}] ${data.message}`);
  });

  es.addEventListener('item', (event) => {
    const data = JSON.parse(event.data);
    state.items.push(data.item);
    els.liveScrapeCountHint.textContent = `${state.items.length} scraped`;
    els.viewLiveResultsBtn.classList.remove('hidden');
    els.resultsSubtitle.textContent = `Scraped ${state.items.length} item(s) so far...`;
    if (state.activeView === 'explorer') {
      renderTable();
    }
  });

  es.addEventListener('done', (event) => {
    const data = JSON.parse(event.data);
    const ds = data.diffSummary || {};
    const parts = [];
    if (ds.added) parts.push(`${ds.added} new`);
    if (ds.updated) parts.push(`${ds.updated} updated`);
    if (ds.reusedFromCache) parts.push(`${ds.reusedFromCache} reused from cache`);
    if (ds.unchanged) parts.push(`${ds.unchanged} unchanged`);
    if (data.skippedExisting) parts.push(`${data.skippedExisting} skipped`);
    const summaryText = parts.length ? ` (${parts.join(', ')})` : '';
    appendLog(`Completed! ${data.count} item(s)${summaryText}.`);
    setBadge('Done', 'done');
    els.liveScrapeCountHint.textContent = `${data.count} item(s)${summaryText}`;
    els.resultsSubtitle.textContent = `Completed: ${data.count} item(s) saved to your history${summaryText}.`;
    cleanupJob();
    loadSavedRuns();
    loadCategoriesSidebar();

    if (state.items.length > 0) {
      els.viewLiveResultsBtn.classList.remove('hidden');
      showView('explorer');
      if (state.datasetMode === 'places' && state.items.some(hasValidCoords)) {
        setDisplayMode('split');
      } else {
        setDisplayMode('table');
      }
    }
  });

  es.addEventListener('error', (event) => {
    if (event.data) {
      const data = JSON.parse(event.data);
      appendLog(`Stopped: ${data.error}`);
      setBadge(data.cancelled ? 'Cancelled' : 'Error', 'error');
      els.resultsSubtitle.textContent = data.error;
      if (data.savedRun) loadSavedRuns();
    } else {
      appendLog('Connection to server stream closed.');
      setBadge('Disconnected', 'error');
    }
    cleanupJob();
  });
}

function cleanupJob() {
  if (state.eventSource) {
    state.eventSource.close();
    state.eventSource = null;
  }
  state.activeJobId = null;
  setRunningUi(false);
}

async function cancelActiveJob() {
  if (!state.activeJobId) return;
  appendLog('Requesting cancellation...');
  await fetch(`/api/jobs/${encodeURIComponent(state.activeJobId)}/cancel`, { method: 'POST' });
}

els.tabPlaces.addEventListener('click', () => switchTab('places'));
els.tabReviews.addEventListener('click', () => switchTab('reviews'));
els.openHistoryQuickBtn.addEventListener('click', () => switchSidebarTab('runs'));
els.goToExplorerBtn.addEventListener('click', () => openSavedDatabase());
els.newScrapeBtn.addEventListener('click', () => switchTab('places'));
els.overlayAllRunsBtn.addEventListener('click', () => {
  const placesRuns = state.savedRuns.filter((r) => r.mode === 'places');
  if (placesRuns.length === 0) return;
  state.selectedRunIds = new Set(placesRuns.map((r) => r.id));
  loadOverlaidRuns({ displayMode: 'map' });
});
els.clearOverlayRunsBtn.addEventListener('click', () => {
  state.selectedRunIds.clear();
  state.overlaidRuns = [];
  renderRunsList();
  renderOverlayLegend();
  if (state.activeView === 'explorer') {
    openSavedDatabase();
  }
});
els.overlayLegendBar.addEventListener('click', (e) => {
  const removeBtn = e.target.closest('button[data-remove-run]');
  if (!removeBtn) return;
  const runId = removeBtn.dataset.removeRun;
  state.selectedRunIds.delete(runId);
  if (state.selectedRunIds.size === 0) {
    state.overlaidRuns = [];
    renderRunsList();
    openSavedDatabase();
  } else {
    loadOverlaidRuns({ displayMode: state.displayMode });
  }
});
els.viewLiveResultsBtn.addEventListener('click', () => {
  showView('explorer');
  if (state.datasetMode === 'places' && state.items.some(hasValidCoords)) {
    setDisplayMode('split');
  }
});

els.displayModeSwitch.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-display]');
  if (!btn) return;
  setDisplayMode(btn.dataset.display);
});
els.sidebarTabCategories.addEventListener('click', () => switchSidebarTab('categories'));
els.sidebarTabRuns.addEventListener('click', () => switchSidebarTab('runs'));
els.stopPlacesBtn.addEventListener('click', cancelActiveJob);
els.stopReviewsBtn.addEventListener('click', cancelActiveJob);
els.refreshRunsBtn.addEventListener('click', async () => {
  await fetch('/api/places/sync', { method: 'POST' });
  loadSavedRuns();
  loadCategoriesSidebar();
});
els.openAllSavedBtn.addEventListener('click', () => openSavedDatabase());

els.groupsList.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-group]');
  if (!btn) return;
  openSavedDatabase({ group: btn.dataset.group });
});

els.categoriesList.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-category]');
  if (!btn) return;
  openSavedDatabase({ category: btn.dataset.category });
});

els.categoryFilterSelect.addEventListener('change', (e) => {
  state.categoryFilter = e.target.value;
  renderTable();
});

const ZOOM_RADIUS_METERS = {
  15: 2000,
  14: 5000,
  13: 10000,
  12: 20000,
};

const ZOOM_RADIUS_LABELS = {
  15: '~2 km (15z)',
  14: '~5 km (14z)',
  13: '~10 km (13z)',
  12: '~20 km (12z)',
};

function createTargetPinIcon() {
  return window.L.divIcon({
    className: '',
    html: '<div class="target-point-pin"></div>',
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30],
  });
}

function updateSelectedLocationUI() {
  const loc = state.selectedLocation;
  if (!loc) {
    els.selectedLocationInfo.classList.add('hidden');
    els.selectedLocationEmpty.classList.remove('hidden');
    els.clearLocationBtn.classList.add('hidden');
    els.locationStatusHint.innerHTML = 'Click anywhere on the map to pin a target area, or click <strong>Locate Me</strong>.';
    return;
  }

  const zoom = Number(els.locationZoomSelect.value) || 14;
  loc.zoom = zoom;

  els.selectedLocationEmpty.classList.add('hidden');
  els.selectedLocationInfo.classList.remove('hidden');
  els.clearLocationBtn.classList.remove('hidden');
  els.selectedLocationSource.textContent = loc.source === 'geolocation' ? 'My Location' : 'Selected on Map';
  els.selectedLocationLabel.textContent = loc.label || `${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)}`;
  els.selectedLocationAddress.textContent = loc.displayName || '';
  els.selectedLocationCoords.textContent = `${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)}`;
  els.selectedLocationRadius.textContent = ZOOM_RADIUS_LABELS[zoom] || `${zoom}z`;

  if (state.pickerCircle) {
    state.pickerCircle.setRadius(ZOOM_RADIUS_METERS[zoom] || 5000);
  }
  if (state.pickerMarker) {
    state.pickerMarker.setTooltipContent(`Target: ${loc.label || `${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}`}`);
  }
}

function ensurePickerMap() {
  if (state.pickerMap || typeof window.L === 'undefined') return state.pickerMap;

  // Default center: first saved place with coords, or Jakarta
  const fallbackPlace = state.items.find(hasValidCoords);
  const initialLat = state.selectedLocation?.latitude ?? fallbackPlace?.latitude ?? -6.2088;
  const initialLng = state.selectedLocation?.longitude ?? fallbackPlace?.longitude ?? 106.8456;

  state.pickerMap = window.L.map(els.locationPickerMap, {
    scrollWheelZoom: true,
  }).setView([initialLat, initialLng], 12);

  window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors',
  }).addTo(state.pickerMap);

  state.pickerMap.on('click', (e) => {
    setSelectedLocation(e.latlng.lat, e.latlng.lng, 'map');
  });

  return state.pickerMap;
}

function updatePickerMarker(lat, lng, { pan = true } = {}) {
  const map = state.pickerMap;
  if (!map) return;

  const zoom = Number(els.locationZoomSelect.value) || 14;
  const radius = ZOOM_RADIUS_METERS[zoom] || 5000;

  if (!state.pickerMarker) {
    state.pickerMarker = window.L.marker([lat, lng], {
      draggable: true,
      icon: createTargetPinIcon(),
      zIndexOffset: 900,
    })
      .bindTooltip('Target Scrape Point', { direction: 'top', offset: [0, -28] })
      .addTo(map);
    state.pickerMarker.on('dragend', () => {
      const pos = state.pickerMarker.getLatLng();
      setSelectedLocation(pos.lat, pos.lng, 'map', { pan: false });
    });
  } else {
    state.pickerMarker.setLatLng([lat, lng]);
  }

  if (!state.pickerCircle) {
    state.pickerCircle = window.L.circle([lat, lng], {
      radius,
      color: '#1a73e8',
      fillColor: '#1a73e8',
      fillOpacity: 0.12,
      weight: 1.5,
    }).addTo(map);
  } else {
    state.pickerCircle.setLatLng([lat, lng]);
    state.pickerCircle.setRadius(radius);
  }

  if (pan) {
    map.setView([lat, lng], Math.max(map.getZoom(), 13));
  }
}

function renderAreaStats(record, { cached = false } = {}) {
  if (!record) {
    els.areaStatsEmpty.classList.remove('hidden');
    els.areaStatsBody.classList.add('hidden');
    els.refreshAreaStatsBtn.classList.add('hidden');
    els.areaStatsStatusBadge.textContent = 'Pilih lokasi di peta';
    els.areaStatsStatusBadge.className = 'status-badge';
    return;
  }

  els.areaStatsEmpty.classList.add('hidden');
  els.areaStatsBody.classList.remove('hidden');
  els.refreshAreaStatsBtn.classList.remove('hidden');
  els.areaStatsStatusBadge.textContent = cached ? 'Dari Database Lokal' : 'Tersimpan di Database';
  els.areaStatsStatusBadge.className = 'status-badge done';

  // 1. Population
  els.areaStatPopValue.textContent = record.population?.formatted || 'Tidak tersedia';
  els.areaStatPopMeta.textContent = [
    record.population?.scope,
    record.population?.year ? `Tahun ${record.population.year}` : null,
    record.population?.source,
  ]
    .filter(Boolean)
    .join(' · ');

  // 2. Regional GDP / PDRB
  els.areaStatGdpValue.textContent = record.gdp?.formatted || 'Tidak tersedia';
  els.areaStatGdpMeta.textContent = [record.gdp?.scope, record.gdp?.source].filter(Boolean).join(' · ');

  // 3a. Campuses
  const radiusKm = ((record.radiusMeters || 5000) / 1000).toFixed(1);
  els.areaStatCampusValue.textContent =
    typeof record.poi?.campuses === 'number' ? `${record.poi.campuses} kampus` : 'Tidak tersedia';
  els.areaStatCampusMeta.textContent = record.poi?.campusSamples?.length
    ? `Radius ${radiusKm} km · ${record.poi.campusSamples.slice(0, 3).join(', ')}`
    : `Radius ${radiusKm} km · ${record.poi?.source || 'OpenStreetMap'}`;

  // 3b. Housing
  els.areaStatHousingValue.textContent =
    typeof record.poi?.totalHousing === 'number' ? `${record.poi.totalHousing} area/unit` : 'Tidak tersedia';
  els.areaStatHousingMeta.textContent =
    typeof record.poi?.totalHousing === 'number'
      ? `Perumahan: ${record.poi.residentialZones ?? 0} · Apartemen/Asrama: ${record.poi.apartments ?? 0}${
          record.poi.housingSamples?.length ? ` (${record.poi.housingSamples.slice(0, 2).join(', ')})` : ''
        }`
      : `Radius ${radiusKm} km · ${record.poi?.source || 'OpenStreetMap'}`;

  // 4. Narrative
  els.areaNarrativeProvider.textContent = record.narrative?.provider || 'Summary';
  els.areaNarrativeProvider.className = `status-badge ${record.narrative?.aiGenerated ? 'running' : ''}`.trim();
  els.areaNarrativeText.textContent = record.narrative?.text || 'Narasi belum tersedia.';

  // Sources
  const sources = record.sources || [];
  els.areaSourcesList.innerHTML = sources
    .map(
      (s) =>
        `<a class="source-link" href="${escapeHtml(s.url)}" target="_blank" rel="noopener" title="${escapeHtml(s.note || '')}">${escapeHtml(s.name)} ↗</a>`
    )
    .join('');
}

async function loadSavedAreaStatsList(selectedId = '') {
  try {
    const res = await fetch('/api/area-stats');
    if (!res.ok) return;
    const data = await res.json();
    const records = data.records || [];
    els.savedAreaStatsSelect.innerHTML = [
      `<option value="">Riwayat Statistik Tersimpan (${records.length})</option>`,
      ...records.map(
        (r) =>
          `<option value="${escapeHtml(r.id)}" ${r.id === selectedId ? 'selected' : ''}>${escapeHtml(
            r.areaName
          )} (${((r.radiusMeters || 5000) / 1000).toFixed(0)} km)</option>`
      ),
    ].join('');
  } catch {
    // Ignore
  }
}

async function fetchAreaStatsForLocation(loc, { forceRefresh = false } = {}) {
  if (!loc || !hasValidCoords(loc)) return;
  const zoom = Number(els.locationZoomSelect.value) || 14;
  const radiusMeters = ZOOM_RADIUS_METERS[zoom] || 5000;

  els.areaStatsStatusBadge.textContent = 'Menganalisis wilayah...';
  els.areaStatsStatusBadge.className = 'status-badge running';

  try {
    const res = await fetch('/api/area-stats/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        latitude: loc.latitude,
        longitude: loc.longitude,
        radiusMeters,
        areaName: loc.label || '',
        displayName: loc.displayName || '',
        city: loc.city || '',
        province: loc.province || '',
        country: loc.country || '',
        forceRefresh,
      }),
    });
    if (!res.ok) throw new Error('Gagal memuat statistik wilayah');
    const data = await res.json();
    if (data.record) {
      renderAreaStats(data.record, { cached: Boolean(data.cached) });
      loadSavedAreaStatsList(data.record.id);
    }
  } catch (err) {
    els.areaStatsStatusBadge.textContent = `Error: ${err.message}`;
    els.areaStatsStatusBadge.className = 'status-badge error';
  }
}

async function setSelectedLocation(lat, lng, source = 'map', { pan = true } = {}) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return;

  const zoom = Number(els.locationZoomSelect.value) || 14;
  state.selectedLocation = {
    latitude,
    longitude,
    zoom,
    source,
    label: 'Resolving location name...',
    displayName: '',
    city: '',
    province: '',
    country: '',
  };
  updateSelectedLocationUI();
  updatePickerMarker(latitude, longitude, { pan });

  try {
    const res = await fetch(`/api/reverse-geocode?lat=${encodeURIComponent(latitude)}&lng=${encodeURIComponent(longitude)}`);
    if (res.ok) {
      const info = await res.json();
      if (
        state.selectedLocation &&
        state.selectedLocation.latitude === latitude &&
        state.selectedLocation.longitude === longitude
      ) {
        state.selectedLocation.label = info.label || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
        state.selectedLocation.displayName = info.displayName || '';
        state.selectedLocation.city = info.city || '';
        state.selectedLocation.province = info.province || '';
        state.selectedLocation.country = info.country || '';
        updateSelectedLocationUI();
        fetchAreaStatsForLocation(state.selectedLocation);
      }
    }
  } catch {
    if (state.selectedLocation) {
      state.selectedLocation.label = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
      updateSelectedLocationUI();
      fetchAreaStatsForLocation(state.selectedLocation);
    }
  }
}

function clearSelectedLocation() {
  state.selectedLocation = null;
  if (state.pickerMarker && state.pickerMap) {
    state.pickerMap.removeLayer(state.pickerMarker);
    state.pickerMarker = null;
  }
  if (state.pickerCircle && state.pickerMap) {
    state.pickerMap.removeLayer(state.pickerCircle);
    state.pickerCircle = null;
  }
  updateSelectedLocationUI();
}

function renderUserLocationOnPicker({ pan = false } = {}) {
  if (!state.pickerMap || !state.userLocation || typeof window.L === 'undefined') return;
  const { latitude, longitude } = state.userLocation;
  if (!state.pickerUserMarker) {
    state.pickerUserMarker = window.L.marker([latitude, longitude], {
      icon: createUserLocationIcon(),
      zIndexOffset: 1000,
    })
      .bindTooltip('Your Location (click to select)', { direction: 'top', offset: [0, -10] })
      .addTo(state.pickerMap);
    state.pickerUserMarker.on('click', () => {
      if (state.userLocation) {
        setSelectedLocation(state.userLocation.latitude, state.userLocation.longitude, 'geolocation');
      }
    });
  } else {
    state.pickerUserMarker.setLatLng([latitude, longitude]);
  }
  if (pan) {
    state.pickerMap.setView([latitude, longitude], Math.max(state.pickerMap.getZoom(), 13));
  }
}

function detectUserLocation({ setAsTarget = false, centerResultsMap = false } = {}) {
  if (!navigator.geolocation) {
    els.locationStatusHint.textContent = 'Geolocation is not supported by this browser.';
    return;
  }
  if (setAsTarget) {
    els.locateMeBtn.disabled = true;
    els.locationStatusHint.textContent = 'Detecting your current location...';
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      if (setAsTarget) els.locateMeBtn.disabled = false;
      state.userLocation = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      };
      renderUserLocationOnPicker({ pan: !state.selectedLocation });
      if (setAsTarget) {
        openLocationPicker();
        setSelectedLocation(pos.coords.latitude, pos.coords.longitude, 'geolocation');
      }
      if (centerResultsMap && state.activeView === 'explorer') {
        renderAuxMapLayers();
        if (state.map) {
          state.map.setView([pos.coords.latitude, pos.coords.longitude], 14, { animate: true });
        }
      }
    },
    (err) => {
      if (setAsTarget) {
        els.locateMeBtn.disabled = false;
        els.locationStatusHint.textContent = `Could not detect location (${err.message}). Use "Select on Map" instead.`;
      }
    },
    { enableHighAccuracy: true, timeout: 10000 }
  );
}

function openLocationPicker() {
  els.locationPickerPanel.classList.remove('hidden');
  const map = ensurePickerMap();
  requestAnimationFrame(() => {
    map?.invalidateSize();
    renderUserLocationOnPicker({ pan: !state.selectedLocation });
    if (state.selectedLocation) {
      updatePickerMarker(state.selectedLocation.latitude, state.selectedLocation.longitude, { pan: true });
    }
  });
  if (!state.userLocation && navigator.permissions?.query) {
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((perm) => {
        if (perm.state === 'granted') {
          detectUserLocation({ setAsTarget: false });
        }
      })
      .catch(() => {});
  }
}

els.locateMeBtn.addEventListener('click', () => {
  detectUserLocation({ setAsTarget: true });
});

els.showMyLocationOnMapBtn.addEventListener('click', () => {
  detectUserLocation({ setAsTarget: false, centerResultsMap: true });
});

els.clearLocationBtn.addEventListener('click', clearSelectedLocation);

els.locationZoomSelect.addEventListener('change', () => {
  if (state.selectedLocation) {
    updateSelectedLocationUI();
    fetchAreaStatsForLocation(state.selectedLocation);
  }
});

els.refreshAreaStatsBtn.addEventListener('click', () => {
  if (state.selectedLocation) {
    fetchAreaStatsForLocation(state.selectedLocation, { forceRefresh: true });
  }
});

els.savedAreaStatsSelect.addEventListener('change', async (e) => {
  const id = e.target.value;
  if (!id) return;
  const res = await fetch(`/api/area-stats/${encodeURIComponent(id)}`);
  if (!res.ok) return;
  const record = await res.json();
  renderAreaStats(record, { cached: true });
  state.selectedLocation = {
    latitude: record.latitude,
    longitude: record.longitude,
    zoom: Number(els.locationZoomSelect.value) || 14,
    source: 'map',
    label: record.areaName,
    displayName: record.displayName,
    city: record.city,
    province: record.province,
    country: record.country,
  };
  updateSelectedLocationUI();
  updatePickerMarker(record.latitude, record.longitude, { pan: true });
});

els.compareUpdatesCheckbox?.addEventListener('change', () => {
  if (els.compareUpdatesCheckbox.checked) {
    els.skipExistingCheckbox.checked = false;
  }
});

els.skipExistingCheckbox?.addEventListener('change', () => {
  if (els.skipExistingCheckbox.checked && els.compareUpdatesCheckbox) {
    els.compareUpdatesCheckbox.checked = false;
  }
});

els.placesForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const query = els.queryInput.value.trim();
  const maxResults = Number(els.maxResultsInput.value) || 15;
  const headless = els.placesHeadless.checked;
  const skipExisting = els.skipExistingCheckbox.checked;
  const compareUpdates = Boolean(els.compareUpdatesCheckbox?.checked);
  if (!query) return;

  const location = state.selectedLocation
    ? {
        latitude: state.selectedLocation.latitude,
        longitude: state.selectedLocation.longitude,
        zoom: Number(els.locationZoomSelect.value) || 14,
        label: state.selectedLocation.label,
        source: state.selectedLocation.source,
      }
    : null;

  const res = await fetch('/api/jobs/places', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, maxResults, headless, skipExisting, compareUpdates, location }),
  });
  const data = await res.json();
  if (!res.ok) {
    appendLog(`Error: ${data.error || 'Failed to start job'}`, true);
    setBadge('Error', 'error');
    return;
  }
  connectJobStream(data.jobId, 'places', query);
});

els.reviewsForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const placeUrl = els.placeUrlInput.value.trim();
  const maxReviews = Number(els.maxReviewsInput.value) || 30;
  const sortBy = els.sortBySelect.value;
  const headless = els.reviewsHeadless.checked;
  if (!placeUrl) return;

  const res = await fetch('/api/jobs/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ placeUrl, maxReviews, sortBy, headless }),
  });
  const data = await res.json();
  if (!res.ok) {
    appendLog(`Error: ${data.error || 'Failed to start job'}`, true);
    setBadge('Error', 'error');
    return;
  }
  connectJobStream(data.jobId, 'reviews', 'Place Reviews');
});

els.tableSearchInput.addEventListener('input', (e) => {
  state.searchText = e.target.value;
  renderTable();
});

els.filterChips.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-filter]');
  if (!btn) return;
  state.filterChip = btn.dataset.filter;
  renderTable();
});

els.tableBody.addEventListener('click', (e) => {
  const mapBtn = e.target.closest('.locate-map-btn');
  if (mapBtn) {
    const idx = Number(mapBtn.dataset.index);
    if (state.displayMode === 'table') {
      setDisplayMode('split', { autoFit: false });
    }
    setTimeout(() => {
      const marker = state.markerByIndex.get(idx);
      if (marker && state.map) {
        state.map.invalidateSize();
        state.map.setView(marker.getLatLng(), 16, { animate: true });
        marker.openPopup();
      }
    }, 150);
    return;
  }

  const btn = e.target.closest('.scrape-reviews-btn');
  if (!btn) return;
  const url = btn.dataset.url;
  if (!url) return;
  els.placeUrlInput.value = url;
  switchTab('reviews');
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

els.fitMapBtn.addEventListener('click', () => {
  fitMapToMarkers();
});

els.runsList.addEventListener('change', (e) => {
  const checkbox = e.target.closest('input[data-check-run]');
  if (!checkbox) return;
  const runId = checkbox.dataset.checkRun;
  if (checkbox.checked) {
    state.selectedRunIds.add(runId);
  } else {
    state.selectedRunIds.delete(runId);
  }
  if (state.selectedRunIds.size === 0) {
    state.overlaidRuns = [];
    renderRunsList();
    renderOverlayLegend();
  } else {
    loadOverlaidRuns({ displayMode: state.displayMode === 'table' ? 'split' : state.displayMode });
  }
});

els.runsList.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-run-id]');
  if (!btn) return;
  openSavedRun(btn.dataset.runId);
});

els.exportCsvBtn.addEventListener('click', () => {
  const filtered = getFilteredItems();
  if (filtered.length === 0) return;
  const cols = Object.keys(filtered[0]);
  const csv = [cols.map(escapeCsvCell).join(','), ...filtered.map((row) => cols.map((c) => escapeCsvCell(row[c])).join(','))].join('\n');
  const slug = (state.datasetLabel || 'export').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  downloadBlob(`${slug}.csv`, `${csv}\n`, 'text/csv;charset=utf-8');
});

els.exportJsonBtn.addEventListener('click', () => {
  const filtered = getFilteredItems();
  if (filtered.length === 0) return;
  const slug = (state.datasetLabel || 'export').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  downloadBlob(`${slug}.json`, JSON.stringify(filtered, null, 2), 'application/json;charset=utf-8');
});

els.toggleLoginPwBtn?.addEventListener('click', () => {
  const isHidden = els.loginPassword.type === 'password';
  els.loginPassword.type = isHidden ? 'text' : 'password';
  els.toggleLoginPwBtn.textContent = isHidden ? 'Hide' : 'Show';
  els.toggleLoginPwBtn.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
});

els.loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.loginError.classList.add('hidden');
  els.loginSubmitBtn.disabled = true;

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: els.loginUsername.value.trim(),
        password: els.loginPassword.value,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      els.loginError.textContent = data.error || 'Sign in failed.';
      els.loginError.classList.remove('hidden');
      return;
    }
    showConsoleForUser(data.user);
  } catch {
    els.loginError.textContent = 'Cannot reach server. Please try again.';
    els.loginError.classList.remove('hidden');
  } finally {
    els.loginSubmitBtn.disabled = false;
  }
});

els.logoutBtn.addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
  showAuthScreen();
});

els.tabUsers.addEventListener('click', () => showView('users'));
els.reloadUsersBtn.addEventListener('click', loadIamData);

els.iamSubTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-iam-tab]');
  if (!btn) return;
  switchIamTab(btn.dataset.iamTab);
});

els.createRoleForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const permissions = Array.from(els.createRolePerms.querySelectorAll('input[name="perm"]:checked')).map((el) => el.value);
  const res = await fetch('/api/roles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: els.newRoleName.value.trim(),
      description: els.newRoleDesc.value.trim(),
      permissions,
      limits: {
        maxPlacesPerScrape: Number(els.newRoleMaxPlaces.value) || 0,
        maxReviewsPerScrape: Number(els.newRoleMaxReviews.value) || 0,
        dailyScrapeLimit: Number(els.newRoleDailyScrapes.value) || 0,
        dailyAreaStatsLimit: Number(els.newRoleDailyStats.value) || 0,
      },
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    showUserFeedback(data.error || 'Failed to create role.', true);
    return;
  }
  els.createRoleForm.reset();
  showUserFeedback(`Role "${data.role.name}" created successfully.`);
  loadIamData();
});

els.rolesCardsGrid.addEventListener('click', async (e) => {
  const saveBtn = e.target.closest('button[data-save-role]');
  if (saveBtn) {
    const roleId = saveBtn.dataset.saveRole;
    const card = saveBtn.closest('[data-role-card]');
    if (!card) return;
    const permissions = Array.from(card.querySelectorAll('input[data-role-perm]:checked')).map((el) => el.dataset.rolePerm);
    const limits = {};
    for (const input of card.querySelectorAll('input[data-role-limit]')) {
      limits[input.dataset.roleLimit] = Number(input.value) || 0;
    }
    const res = await fetch(`/api/roles/${encodeURIComponent(roleId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ permissions, limits }),
    });
    const data = await res.json();
    if (!res.ok) {
      showUserFeedback(data.error || 'Failed to update role.', true);
      return;
    }
    showUserFeedback(`Saved permissions & limits for role "${data.role.name}".`);
    loadIamData();
    return;
  }

  const delBtn = e.target.closest('button[data-delete-role]');
  if (delBtn) {
    const roleId = delBtn.dataset.deleteRole;
    if (!window.confirm(`Delete custom role "${roleId}"?`)) return;
    const res = await fetch(`/api/roles/${encodeURIComponent(roleId)}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      showUserFeedback(data.error || 'Failed to delete role.', true);
      return;
    }
    showUserFeedback(`Role "${roleId}" deleted.`);
    loadIamData();
  }
});

els.createUserForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const res = await fetch('/api/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: els.newUserUsername.value.trim(),
      displayName: els.newUserDisplayName.value.trim(),
      password: els.newUserPassword.value,
      role: els.newUserRole.value,
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    showUserFeedback(data.error || 'Failed to create user.', true);
    return;
  }
  els.createUserForm.reset();
  showUserFeedback(`User "${data.user.username}" (${data.user.role}) created successfully.`);
  loadUsersTable();
});

els.usersTableBody.addEventListener('change', async (e) => {
  const select = e.target.closest('select[data-user-role]');
  if (!select) return;
  const userId = select.dataset.userRole;
  const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: select.value }),
  });
  const data = await res.json();
  if (!res.ok) {
    showUserFeedback(data.error || 'Failed to update role.', true);
    loadUsersTable();
    return;
  }
  showUserFeedback(`Updated "${data.user.username}" role to ${data.user.role}.`);
});

els.usersTableBody.addEventListener('click', async (e) => {
  const toggleBtn = e.target.closest('button[data-toggle-active]');
  if (toggleBtn) {
    const userId = toggleBtn.dataset.toggleActive;
    const active = toggleBtn.dataset.nextActive === 'true';
    const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active }),
    });
    const data = await res.json();
    if (!res.ok) {
      showUserFeedback(data.error || 'Failed to update status.', true);
      return;
    }
    showUserFeedback(`Account "${data.user.username}" is now ${data.user.active ? 'active' : 'disabled'}.`);
    loadUsersTable();
    return;
  }

  const resetBtn = e.target.closest('button[data-reset-pw]');
  if (resetBtn) {
    const userId = resetBtn.dataset.resetPw;
    const newPassword = window.prompt('Enter new password (min. 6 characters):');
    if (!newPassword) return;
    const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      showUserFeedback(data.error || 'Failed to reset password.', true);
      return;
    }
    showUserFeedback(`Password reset for "${data.user.username}".`);
    return;
  }

  const delBtn = e.target.closest('button[data-delete-user]');
  if (delBtn) {
    const userId = delBtn.dataset.deleteUser;
    if (!window.confirm('Delete this user account permanently?')) return;
    const res = await fetch(`/api/users/${encodeURIComponent(userId)}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      showUserFeedback(data.error || 'Failed to delete user.', true);
      return;
    }
    showUserFeedback('User deleted.');
    loadUsersTable();
  }
});

function getCurrentTheme() {
  const attr = document.documentElement.getAttribute('data-theme');
  if (attr === 'dark' || attr === 'light') return attr;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme, { persist = true } = {}) {
  const next = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  if (persist) {
    try {
      localStorage.setItem('gm_theme', next);
    } catch {
      // Ignore storage errors
    }
  }
  const isDark = next === 'dark';
  for (const btn of [els.themeToggleBtn, els.authThemeToggleBtn]) {
    if (!btn) continue;
    const iconEl = btn.querySelector('.theme-icon');
    const labelEl = btn.querySelector('.theme-label');
    if (iconEl) iconEl.textContent = isDark ? '☀️' : '🌙';
    if (labelEl) labelEl.textContent = isDark ? 'Light' : 'Dark';
    btn.setAttribute('aria-pressed', String(isDark));
    btn.title = isDark ? 'Switch to Light mode' : 'Switch to Dark mode';
  }
}

function toggleTheme() {
  applyTheme(getCurrentTheme() === 'dark' ? 'light' : 'dark', { persist: true });
}

els.themeToggleBtn?.addEventListener('click', toggleTheme);
els.authThemeToggleBtn?.addEventListener('click', toggleTheme);
applyTheme(getCurrentTheme(), { persist: false });

async function bootstrapApp() {
  try {
    const res = await fetch('/api/auth/me');
    if (res.ok) {
      const data = await res.json();
      showConsoleForUser(data.user);
      return;
    }
  } catch {
    // Fall through to login screen
  }
  showAuthScreen();
}

bootstrapApp();
