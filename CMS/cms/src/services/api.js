const API_BASE_URL = 'http://localhost:5000/api';

/**
 * Shared API Client
 */
const api = {
    // 1. Authentication
    login: async (credentials) => {
        const response = await fetch(`${API_BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials)
        });
        return response.json();
    },

    // 2. CEO Dashboard
    getCeoDashboard: async () => {
        const response = await fetch(`${API_BASE_URL}/ceo/dashboard`);
        return response.json();
    },

    // 3. Manager Dashboard
    getMgrDashboard: async () => {
        const response = await fetch(`${API_BASE_URL}/mgr/dashboard`);
        return response.json();
    },

    // 4. Employee Panel
    getEmpDashboard: async (empId) => {
        const response = await fetch(`${API_BASE_URL}/emp/dashboard/${empId}`);
        return response.json();
    },

    // 5. Actions
    saveCall: async (callData) => {
        const response = await fetch(`${API_BASE_URL}/save-call`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(callData)
        });
        return response.json();
    },

    createEmployee: async (empData) => {
        const response = await fetch(`${API_BASE_URL}/create-employee`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(empData)
        });
        return response.json();
    },

    // 6. Manager Actions
    addCustomer: async (data) => {
        const response = await fetch(`${API_BASE_URL}/add-customer`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
        });
        return response.json();
    },

    addTeam: async (data) => {
        const response = await fetch(`${API_BASE_URL}/add-team`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
        });
        return response.json();
    },

    assignTeamMember: async (data) => {
        const response = await fetch(`${API_BASE_URL}/assign-team-member`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
        });
        return response.json();
    },

    reassignCustomer: async (data) => {
        const response = await fetch(`${API_BASE_URL}/reassign-customer`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
        });
        return response.json();
    },

    clearHistory: async () => {
        const response = await fetch(`${API_BASE_URL}/clear-history`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }
        });
        return response.json();
    },

    uploadAndAssign: async (data) => {
        const response = await fetch(`${API_BASE_URL}/upload-assign`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
        });
        return response.json();
    },

    assignToManager: async (data) => {
        const response = await fetch(`${API_BASE_URL}/assign-to-manager`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
        });
        return response.json();
    },

    globalAutoAssign: async (data) => {
        const response = await fetch(`${API_BASE_URL}/global-auto-assign`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
        });
        return response.json();
    },

    manualAssign: async (data) => {
        const response = await fetch(`${API_BASE_URL}/manual-assign`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
        });
        return response.json();
    },

    getMgrAssignedTasks: async (managerId) => {
        const response = await fetch(`${API_BASE_URL}/mgr/assigned-tasks?manager_id=${managerId}`);
        return response.json();
    }
};

export default api;
