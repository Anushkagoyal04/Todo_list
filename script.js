const API_URL = 'http://localhost:5000/todos';

let todos = [];
let currentFilter = 'all';

// Fetch all todos
async function fetchTodos() {
    try {
        const response = await fetch(API_URL);
        todos = await response.json();
        renderTodos();
        updateStats();
    } catch (error) {
        console.error('Error fetching todos:', error);
    }
}

// Update statistics
async function updateStats() {
    try {
        const response = await fetch('http://localhost:5000/todos/stats');
        const stats = await response.json();
        document.getElementById('taskCount').textContent = `${stats.active} task${stats.active !== 1 ? 's' : ''} remaining`;
        document.getElementById('totalCount').textContent = `Total: ${stats.total}`;
    } catch (error) {
        console.error('Error fetching stats:', error);
    }
}

// Add new todo
async function addTodo() {
    const input = document.getElementById('todoInput');
    const text = input.value.trim();
    
    if (!text) return;
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ text })
        });
        
        const newTodo = await response.json();
        todos.push(newTodo);
        input.value = '';
        renderTodos();
        updateStats();
    } catch (error) {
        console.error('Error adding todo:', error);
    }
}

// Update todo
async function updateTodo(id, updates) {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(updates)
        });
        
        const updatedTodo = await response.json();
        const index = todos.findIndex(t => t.id === id);
        if (index !== -1) {
            todos[index] = updatedTodo;
            renderTodos();
            updateStats();
        }
    } catch (error) {
        console.error('Error updating todo:', error);
    }
}

// Delete todo
async function deleteTodo(id) {
    try {
        await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });
        
        todos = todos.filter(t => t.id !== id);
        renderTodos();
        updateStats();
    } catch (error) {
        console.error('Error deleting todo:', error);
    }
}

// Clear completed todos
async function clearCompleted() {
    try {
        await fetch('http://localhost:5000/todos/clear-completed', {
            method: 'DELETE'
        });
        
        todos = todos.filter(t => !t.completed);
        renderTodos();
        updateStats();
    } catch (error) {
        console.error('Error clearing completed:', error);
    }
}

// Render todos based on current filter
function renderTodos() {
    const todoList = document.getElementById('todoList');
    let filteredTodos = todos;
    
    if (currentFilter === 'active') {
        filteredTodos = todos.filter(t => !t.completed);
    } else if (currentFilter === 'completed') {
        filteredTodos = todos.filter(t => t.completed);
    }
    
    if (filteredTodos.length === 0) {
        todoList.innerHTML = '<div style="text-align: center; color: #999; padding: 40px;">No tasks to display</div>';
    } else {
        todoList.innerHTML = filteredTodos.map(todo => `
            <li class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                <input type="checkbox" class="todo-checkbox" ${todo.completed ? 'checked' : ''}>
                <span class="todo-text">${escapeHtml(todo.text)}</span>
                <button class="delete-btn">Delete</button>
            </li>
        `).join('');
        
        // Add event listeners
        document.querySelectorAll('.todo-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const li = e.target.closest('.todo-item');
                const id = parseInt(li.dataset.id);
                const todo = todos.find(t => t.id === id);
                updateTodo(id, { ...todo, completed: e.target.checked });
            });
        });
        
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const li = e.target.closest('.todo-item');
                const id = parseInt(li.dataset.id);
                deleteTodo(id);
            });
        });
    }
}

// Helper function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Event listeners
document.getElementById('addBtn').addEventListener('click', addTodo);
document.getElementById('todoInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTodo();
});
document.getElementById('clearCompleted').addEventListener('click', clearCompleted);

// Filter buttons
document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderTodos();
    });
});

// Initial load
fetchTodos();