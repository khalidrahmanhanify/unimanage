import { API_BASE_URL, checkResponse, fetchItems } from './ords.js'

async function handleResponse(response) {
    await checkResponse(response)
    const text = await response.text()
    if (!text) return null
    try {
        return JSON.parse(text)
    } catch {
        return text
    }
}

// ==========================================
// STUDENTS API
// ==========================================

// Get all students
export const getStudents = () => fetchItems('students')

// Get one student
export const getStudentById = async (id) => {
    const response = await fetch(`${API_BASE_URL}/students/${id}`);

    return handleResponse(response);
};

// Add student
export const addStudent = async (student) => {
    const response = await fetch(`${API_BASE_URL}/students/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(student)
    });

    return handleResponse(response);
};

// Update student
export const updateStudent = async (id, student) => {
    const response = await fetch(`${API_BASE_URL}/students/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(student)
    });

    return handleResponse(response);
};

export const deleteStudent = async (id) => {
    const response = await fetch(`${API_BASE_URL}/students/${id}`, { method: "DELETE" })
    return handleResponse(response)
}

// DEPARTMENTS API
// ==========================================

// Get all departments
export const getDepartments = () => fetchItems('departments')

export const getDepartmentsList = getDepartments;

// Add department
export const addDepartment = async (department) => {
    const response = await fetch(`${API_BASE_URL}/departments/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(department)
    });

    return handleResponse(response);
};

// Update department
export const updateDepartment = async (id, department) => {
    const response = await fetch(`${API_BASE_URL}/departments/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(department)
    });

    return handleResponse(response);
};

// Delete department
export const deleteDepartment = async (id) => {
    const response = await fetch(`${API_BASE_URL}/departments/${id}`, {
        method: "DELETE"
    });

    return handleResponse(response);
};

// ==========================================
// TEACHERS API
// ==========================================

// Get all teachers
export const getTeachers = () => fetchItems('teachers')

// Add teacher
export const addTeacher = async (teacher) => {
    const response = await fetch(`${API_BASE_URL}/teachers/`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(teacher)
    });

    return handleResponse(response);
};

// Update teacher
export const updateTeacher = async (id, teacher) => {
    const response = await fetch(`${API_BASE_URL}/teachers/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(teacher)
    });

    return handleResponse(response);
};

// Delete teacher
export const deleteTeacher = async (id) => {
    const response = await fetch(`${API_BASE_URL}/teachers/${id}`, {
        method: "DELETE"
    });

    return handleResponse(response);
};