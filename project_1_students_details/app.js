// =====================================================================
// AuraGrad - Application State & Logic
// =====================================================================

// Core State: Global students list, loaded from localStorage or initialized with seed data if empty.
let students = [];

// Seed data to give a premium feeling on initial load
const SEED_STUDENTS = [
  {
    roll_number: "2026CS01",
    name: "Aarav Sharma",
    program: "B.Tech CSE",
    contact: "9876543210",
    marks: { english: 88, hindi: 75, physics: 92, chemistry: 85, biology: 90 }
  },
  {
    roll_number: "2026CS02",
    name: "Diya Patel",
    program: "B.Tech CSE",
    contact: "9123456789",
    marks: { english: 92, hindi: 84, physics: 78, chemistry: 89, biology: 95 }
  },
  {
    roll_number: "2026EC03",
    name: "Kabir Mehta",
    program: "B.Tech ECE",
    contact: "8765432109",
    marks: { english: 74, hindi: 80, physics: 85, chemistry: 79, biology: 70 }
  },
  {
    roll_number: "2026ME04",
    name: "Ishita Roy",
    program: "B.Tech ME",
    contact: "9887766554",
    marks: { english: 85, hindi: 90, physics: 88, chemistry: 91, biology: 82 }
  }
];

// Active tab tracking
let currentActiveView = 'dashboard';
let studentToDeleteRoll = null;

// =====================================================================
// INITIALIZATION
// =====================================================================
document.addEventListener("DOMContentLoaded", () => {
  loadFromLocalStorage();
  
  // Initialize Lucide Icons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // Setup Event Listeners
  setupEventListeners();

  // Draw initial dashboard stats and directory table
  updateDashboardStats();
  populateProgramFilters();
  renderStudentsTable();
});

// Load records from LocalStorage
function loadFromLocalStorage() {
  const data = localStorage.getItem("auragrad_students");
  if (data) {
    try {
      students = JSON.parse(data);
    } catch (e) {
      console.error("Failed to parse local storage records, resetting.", e);
      students = [...SEED_STUDENTS];
      saveToLocalStorage();
    }
  } else {
    // Populate with seed data for demonstrations
    students = [...SEED_STUDENTS];
    saveToLocalStorage();
  }
}

// Save records to LocalStorage
function saveToLocalStorage() {
  localStorage.setItem("auragrad_students", JSON.stringify(students));
}

// Setup static DOM event listeners
function setupEventListeners() {
  // Mobile Hamburger menu toggle
  const menuToggleBtn = document.getElementById("menuToggleBtn");
  const sidebarContainer = document.getElementById("sidebarContainer");
  
  menuToggleBtn.addEventListener("click", () => {
    sidebarContainer.classList.toggle("open");
  });

  // Close sidebar on click outside on mobile
  document.addEventListener("click", (e) => {
    if (window.innerWidth <= 768) {
      if (!sidebarContainer.contains(e.target) && !menuToggleBtn.contains(e.target) && sidebarContainer.classList.contains("open")) {
        sidebarContainer.classList.remove("open");
      }
    }
  });

  // DB Export Button
  document.getElementById("btnExport").addEventListener("click", exportDatabase);

  // DB Import Buttons
  const btnImportTrigger = document.getElementById("btnImportTrigger");
  const importFileInput = document.getElementById("importFileInput");

  btnImportTrigger.addEventListener("click", () => {
    importFileInput.click();
  });

  importFileInput.addEventListener("change", importDatabase);

  // Real-time roll number unique validation in Add Student Form
  const rollInput = document.getElementById("studentRoll");
  rollInput.addEventListener("input", () => {
    const value = rollInput.value.trim();
    const isDuplicate = students.some(s => s.roll_number.toLowerCase() === value.toLowerCase());
    const group = rollInput.parentElement;
    const errorMsg = document.getElementById("rollError");

    if (isDuplicate && value !== "") {
      group.classList.add("invalid");
      errorMsg.textContent = "Roll number already exists. It must be unique.";
    } else {
      group.classList.remove("invalid");
      errorMsg.textContent = "Roll number must be unique and non-empty.";
    }
  });

  // Confirm delete modal action button
  document.getElementById("confirmDeleteBtn").addEventListener("click", confirmDeleteStudent);
}

// =====================================================================
// VIEW SWITCHER (NAVIGATION)
// =====================================================================
function switchView(viewId) {
  // Remove active styling from all nav tabs
  document.querySelectorAll(".nav-link").forEach(tab => {
    tab.classList.remove("active");
  });

  // Add active styling to target tab
  const activeTab = document.getElementById(`tab-${viewId}`);
  if (activeTab) activeTab.classList.add("active");

  // Deactivate current view
  document.querySelectorAll(".view-section").forEach(view => {
    view.classList.remove("active");
  });

  // Activate target view
  const targetView = document.getElementById(`view-${viewId}`);
  if (targetView) targetView.classList.add("active");

  currentActiveView = viewId;

  // Update headers depending on tab selection
  const title = document.getElementById("pageTitle");
  const subtitle = document.getElementById("pageSubtitle");

  if (viewId === 'dashboard') {
    title.textContent = "Dashboard";
    subtitle.textContent = "Key statistics and performance overview.";
    updateDashboardStats(); // Refresh stats on switch
  } else if (viewId === 'add') {
    title.textContent = "Register Student";
    subtitle.textContent = "Enter student credentials and scorecards.";
  } else if (viewId === 'view') {
    title.textContent = "Student Directory";
    subtitle.textContent = "Manage, search, and update registered students.";
    populateProgramFilters();
    renderStudentsTable();
  }

  // Close sidebar on mobile after navigating
  const sidebarContainer = document.getElementById("sidebarContainer");
  if (window.innerWidth <= 768) {
    sidebarContainer.classList.remove("open");
  }
}

// =====================================================================
// STATS / CALCULATIONS (DASHBOARD)
// =====================================================================
function updateDashboardStats() {
  const totalCount = students.length;
  document.getElementById("stat-total-students").textContent = totalCount;

  if (totalCount === 0) {
    document.getElementById("stat-class-average").textContent = "0%";
    document.getElementById("stat-top-student").textContent = "N/A";
    
    // Empty lists
    document.getElementById("subjectStatsContainer").innerHTML = `
      <div class="empty-state">
        <i data-lucide="bar-chart-2"></i>
        <p>No statistics to display. Add student records first.</p>
      </div>
    `;
    document.getElementById("rankingsContainer").innerHTML = `
      <div class="empty-state">
        <i data-lucide="award"></i>
        <p>No student ranks available.</p>
      </div>
    `;
    if (typeof lucide !== 'undefined') lucide.createIcons();
    return;
  }

  // Calculate overall class average & individual totals
  let totalSum = 0;
  let totalSubjectsCount = 0;
  
  const subjectSums = { english: 0, hindi: 0, physics: 0, chemistry: 0, biology: 0 };
  const studentRankings = [];

  students.forEach(s => {
    let studentSum = 0;
    Object.keys(s.marks).forEach(sub => {
      const score = Number(s.marks[sub]) || 0;
      studentSum += score;
      subjectSums[sub] += score;
      totalSum += score;
      totalSubjectsCount++;
    });

    const average = studentSum / 5;
    studentRankings.push({
      roll_number: s.roll_number,
      name: s.name,
      program: s.program,
      average: average
    });
  });

  // 1. Overall class average percentage
  const classAvg = totalSum / totalSubjectsCount;
  document.getElementById("stat-class-average").textContent = `${classAvg.toFixed(1)}%`;

  // 2. Rankings list
  studentRankings.sort((a, b) => b.average - a.average);
  const topPerformer = studentRankings[0];
  document.getElementById("stat-top-student").textContent = topPerformer.name;

  // 3. Render Rankings List (Top 5)
  const rankingsContainer = document.getElementById("rankingsContainer");
  rankingsContainer.innerHTML = "";
  
  studentRankings.slice(0, 5).forEach((item, index) => {
    let rankBadgeClass = "other";
    if (index === 0) rankBadgeClass = "gold";
    else if (index === 1) rankBadgeClass = "silver";
    else if (index === 2) rankBadgeClass = "bronze";

    const itemHTML = `
      <div class="ranking-item">
        <div class="rank-student-info">
          <div class="rank-badge ${rankBadgeClass}">${index + 1}</div>
          <div>
            <div class="rank-name">${escapeHTML(item.name)}</div>
            <div class="rank-program">${escapeHTML(item.program)} - Roll: ${escapeHTML(item.roll_number)}</div>
          </div>
        </div>
        <div class="rank-score">${item.average.toFixed(1)}%</div>
      </div>
    `;
    rankingsContainer.insertAdjacentHTML("beforeend", itemHTML);
  });

  // 4. Render Subject-wise Averages
  const subjectStatsContainer = document.getElementById("subjectStatsContainer");
  subjectStatsContainer.innerHTML = "";

  Object.keys(subjectSums).forEach(sub => {
    const subAverage = subjectSums[sub] / totalCount;
    const cleanSubName = sub.charAt(0).toUpperCase() + sub.slice(1);
    
    const barHTML = `
      <div class="subject-row">
        <div class="subject-header">
          <span class="subject-name">${cleanSubName}</span>
          <span class="subject-score">${subAverage.toFixed(1)} / 100</span>
        </div>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill" style="width: ${subAverage}%"></div>
        </div>
      </div>
    `;
    subjectStatsContainer.insertAdjacentHTML("beforeend", barHTML);
  });

  // Trigger Lucide icons inside components if needed
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// =====================================================================
// FORM VALIDATIONS & ACTIONS (ADD / EDIT)
// =====================================================================
function validateStudentForm(formId) {
  const form = document.getElementById(formId);
  const groups = form.querySelectorAll(".form-group");
  let isValid = true;

  // Reset standard validation visual triggers
  groups.forEach(g => g.classList.remove("invalid"));

  // 1. Name Check
  const nameInput = form.querySelector('[id$="StudentName"]');
  if (nameInput && nameInput.value.trim() === "") {
    nameInput.parentElement.classList.add("invalid");
    isValid = false;
  }

  // 2. Roll Check (only for Add Form since it's disabled on Edit)
  const rollInput = form.querySelector('#studentRoll');
  if (rollInput) {
    const val = rollInput.value.trim();
    const isDuplicate = students.some(s => s.roll_number.toLowerCase() === val.toLowerCase());
    
    if (val === "" || isDuplicate) {
      rollInput.parentElement.classList.add("invalid");
      isValid = false;
    }
  }

  // 3. Program Check
  const programInput = form.querySelector('[id$="StudentProgram"]');
  if (programInput && programInput.value.trim() === "") {
    programInput.parentElement.classList.add("invalid");
    isValid = false;
  }

  // 4. Contact Check: Exactly 10 digits
  const contactInput = form.querySelector('[id$="StudentContact"]');
  if (contactInput) {
    const contactVal = contactInput.value.trim();
    const regex = /^\d{10}$/;
    if (!regex.test(contactVal)) {
      contactInput.parentElement.classList.add("invalid");
      isValid = false;
    }
  }

  // 5. Subject Marks checks
  const markInputs = form.querySelectorAll('input[type="number"]');
  markInputs.forEach(input => {
    const markVal = input.value.trim();
    const score = parseFloat(markVal);
    if (markVal === "" || isNaN(score) || score < 0 || score > 100) {
      input.parentElement.classList.add("invalid");
      isValid = false;
    }
  });

  return isValid;
}

// Submit handler for adding students
function handleAddStudentSubmit() {
  if (!validateStudentForm("addStudentForm")) {
    showToast("Please fix the validation errors in the form.", "error");
    return;
  }

  // Collect form inputs
  const roll = document.getElementById("studentRoll").value.trim();
  const name = document.getElementById("studentName").value.trim();
  const program = document.getElementById("studentProgram").value.trim();
  const contact = document.getElementById("studentContact").value.trim();

  const newStudent = {
    roll_number: roll,
    name: name,
    program: program,
    contact: contact,
    marks: {
      english: parseFloat(document.getElementById("markEnglish").value),
      hindi: parseFloat(document.getElementById("markHindi").value),
      physics: parseFloat(document.getElementById("markPhysics").value),
      chemistry: parseFloat(document.getElementById("markChemistry").value),
      biology: parseFloat(document.getElementById("markBiology").value)
    }
  };

  // Save to memory and LocalStorage
  students.push(newStudent);
  saveToLocalStorage();

  // Reset Form
  document.getElementById("addStudentForm").reset();

  showToast(`Successfully registered student: ${name}!`, "success");
  
  // Transition views to the main directory
  switchView('view');
}

// Submit handler for updating students (from edit modal)
function handleEditStudentSubmit() {
  if (!validateStudentForm("editStudentForm")) {
    showToast("Please check all edited values.", "error");
    return;
  }

  const roll = document.getElementById("editOriginalRoll").value;
  const index = students.findIndex(s => s.roll_number === roll);

  if (index === -1) {
    showToast("Error locating target student profile.", "error");
    closeEditModal();
    return;
  }

  // Modify the student object in place
  students[index].name = document.getElementById("editStudentName").value.trim();
  students[index].program = document.getElementById("editStudentProgram").value.trim();
  students[index].contact = document.getElementById("editStudentContact").value.trim();
  students[index].marks = {
    english: parseFloat(document.getElementById("editMarkEnglish").value),
    hindi: parseFloat(document.getElementById("editMarkHindi").value),
    physics: parseFloat(document.getElementById("editMarkPhysics").value),
    chemistry: parseFloat(document.getElementById("editMarkChemistry").value),
    biology: parseFloat(document.getElementById("editMarkBiology").value)
  };

  saveToLocalStorage();
  closeEditModal();
  showToast(`Successfully updated records for ${students[index].name}.`, "success");
  renderStudentsTable();
}

// =====================================================================
// DIRECTORY ACTIONS & FILTERING (DIRECTORY TAB)
// =====================================================================
function populateProgramFilters() {
  const filterDropdown = document.getElementById("tableProgramFilter");
  const activeSelection = filterDropdown.value;

  // Extract distinct, non-empty programs
  const programs = [...new Set(students.map(s => s.program.trim()))].filter(p => p !== "");
  programs.sort();

  filterDropdown.innerHTML = '<option value="">All Programs</option>';
  programs.forEach(prog => {
    const opt = document.createElement("option");
    opt.value = prog;
    opt.textContent = prog;
    if (prog === activeSelection) {
      opt.selected = true;
    }
    filterDropdown.appendChild(opt);
  });
}

function renderStudentsTable() {
  const tableBody = document.getElementById("studentsTableBody");
  const searchQuery = document.getElementById("tableSearchInput").value.toLowerCase().trim();
  const selectedProgram = document.getElementById("tableProgramFilter").value;
  
  tableBody.innerHTML = "";

  // Apply filters
  const filteredList = students.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchQuery) || 
                          s.roll_number.toLowerCase().includes(searchQuery);
    
    const matchesProgram = selectedProgram === "" || 
                           s.program.trim() === selectedProgram.trim();
    
    return matchesSearch && matchesProgram;
  });

  const emptyState = document.getElementById("tableEmptyState");

  if (filteredList.length === 0) {
    emptyState.style.display = "flex";
    if (students.length === 0) {
      document.getElementById("tableEmptyMessage").textContent = "The database is currently empty. Click 'Add Student' to register profiles.";
    } else {
      document.getElementById("tableEmptyMessage").textContent = "No profiles found matching search filters.";
    }
    return;
  }

  emptyState.style.display = "none";

  // Build rows dynamically
  filteredList.forEach(s => {
    const row = document.createElement("tr");

    // Format mark badges for styling feedback
    const formatMark = (val) => {
      const score = Number(val) || 0;
      let badgeClass = "mark-poor";
      if (score >= 90) badgeClass = "mark-excellent";
      else if (score >= 75) badgeClass = "mark-good";
      else if (score >= 50) badgeClass = "mark-average";
      return `<span class="subject-mark-badge ${badgeClass}">${score}</span>`;
    };

    row.innerHTML = `
      <td><span class="roll-badge">${escapeHTML(s.roll_number)}</span></td>
      <td><strong>${escapeHTML(s.name)}</strong></td>
      <td>${escapeHTML(s.program)}</td>
      <td>${escapeHTML(s.contact)}</td>
      <td>${formatMark(s.marks.english)}</td>
      <td>${formatMark(s.marks.hindi)}</td>
      <td>${formatMark(s.marks.physics)}</td>
      <td>${formatMark(s.marks.chemistry)}</td>
      <td>${formatMark(s.marks.biology)}</td>
      <td>
        <div class="actions-cell">
          <button class="btn btn-secondary btn-sm" onclick="openEditModal('${escapeQuotes(s.roll_number)}')" title="Edit profile">
            <i data-lucide="edit-3"></i>
          </button>
          <button class="btn btn-danger btn-sm" onclick="openDeleteModal('${escapeQuotes(s.roll_number)}')" title="Delete profile">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </td>
    `;
    tableBody.appendChild(row);
  });

  // Re-generate Lucide icons for table action buttons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}

// =====================================================================
// MODALS LOGIC
// =====================================================================
function openEditModal(rollNumber) {
  const student = students.find(s => s.roll_number === rollNumber);
  if (!student) {
    showToast("Failed to fetch target profile details.", "error");
    return;
  }

  // Populate input fields in the edit modal
  document.getElementById("editOriginalRoll").value = student.roll_number;
  document.getElementById("editStudentRollDisplay").value = student.roll_number;
  document.getElementById("editStudentName").value = student.name;
  document.getElementById("editStudentProgram").value = student.program;
  document.getElementById("editStudentContact").value = student.contact;

  document.getElementById("editMarkEnglish").value = student.marks.english;
  document.getElementById("editMarkHindi").value = student.marks.hindi;
  document.getElementById("editMarkPhysics").value = student.marks.physics;
  document.getElementById("editMarkChemistry").value = student.marks.chemistry;
  document.getElementById("editMarkBiology").value = student.marks.biology;

  // Clear previous validation triggers
  const form = document.getElementById("editStudentForm");
  form.querySelectorAll(".form-group").forEach(g => g.classList.remove("invalid"));

  // Show Modal
  const modal = document.getElementById("editModalOverlay");
  modal.classList.add("active");
  
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeEditModal() {
  document.getElementById("editModalOverlay").classList.remove("active");
}

function openDeleteModal(rollNumber) {
  const student = students.find(s => s.roll_number === rollNumber);
  if (!student) return;

  studentToDeleteRoll = rollNumber;
  document.getElementById("deleteStudentNameText").textContent = student.name;
  document.getElementById("deleteStudentRollText").textContent = student.roll_number;

  // Display modal
  document.getElementById("deleteModalOverlay").classList.add("active");
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeDeleteModal() {
  document.getElementById("deleteModalOverlay").classList.remove("active");
  studentToDeleteRoll = null;
}

function confirmDeleteStudent() {
  if (!studentToDeleteRoll) return;

  const index = students.findIndex(s => s.roll_number === studentToDeleteRoll);
  if (index !== -1) {
    const deletedName = students[index].name;
    students.splice(index, 1);
    saveToLocalStorage();
    showToast(`Successfully deleted ${deletedName}'s record.`, "info");
    
    // Refresh UI
    renderStudentsTable();
    populateProgramFilters();
  }

  closeDeleteModal();
}

// =====================================================================
// FILE IMPORT & EXPORT LOGIC
// =====================================================================
function exportDatabase() {
  if (students.length === 0) {
    showToast("There is no student data to export.", "warning");
    return;
  }

  const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(students, null, 2))}`;
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute("href", jsonString);
  downloadAnchor.setAttribute("download", `auragrad_student_db_${new Date().toISOString().slice(0,10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();

  showToast("Database exported successfully!", "success");
}

function importDatabase(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const importedData = JSON.parse(e.target.result);
      
      // Simple format check
      if (!Array.isArray(importedData)) {
        throw new Error("Imported data file is not structured as an array.");
      }

      for (let s of importedData) {
        if (!s.roll_number || !s.name || !s.program || !s.contact || !s.marks ||
            typeof s.marks.english === 'undefined' || typeof s.marks.hindi === 'undefined' ||
            typeof s.marks.physics === 'undefined' || typeof s.marks.chemistry === 'undefined' ||
            typeof s.marks.biology === 'undefined') {
          throw new Error("Invalid student schema format in imported items.");
        }
      }

      // Merge or overwrite choice - we will append/overwrite matching rolls
      importedData.forEach(newS => {
        const matchIdx = students.findIndex(s => s.roll_number.toLowerCase() === newS.roll_number.toLowerCase());
        if (matchIdx !== -1) {
          students[matchIdx] = newS; // overwrite duplicate roll
        } else {
          students.push(newS); // append new student
        }
      });

      saveToLocalStorage();
      showToast(`Successfully imported ${importedData.length} records!`, "success");
      
      // Refresh views
      if (currentActiveView === 'dashboard') {
        updateDashboardStats();
      } else if (currentActiveView === 'view') {
        populateProgramFilters();
        renderStudentsTable();
      }

    } catch (err) {
      console.error(err);
      showToast(`Import failed: ${err.message}`, "error");
    } finally {
      // Clear input element so same file can be uploaded again
      event.target.value = "";
    }
  };
  
  reader.readAsText(file);
}

// =====================================================================
// UTILITY HELPERS
// =====================================================================
function showToast(message, type = "info") {
  const toastContainer = document.getElementById("toastContainer");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  
  let iconName = "info";
  if (type === "success") iconName = "check-circle";
  else if (type === "error") iconName = "alert-circle";
  else if (type === "warning") iconName = "alert-triangle";

  toast.innerHTML = `
    <i data-lucide="${iconName}"></i>
    <span>${escapeHTML(message)}</span>
  `;
  
  toastContainer.appendChild(toast);
  if (typeof lucide !== 'undefined') lucide.createIcons();

  // Slide-out and remove animation
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(120%)";
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 4000);
}

function escapeHTML(str) {
  if (!str) return '';
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

function escapeQuotes(str) {
  if (!str) return '';
  return str.replace(/'/g, "\\'");
}
