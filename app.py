from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3
from datetime import datetime
from contextlib import contextmanager

app = Flask(__name__)
CORS(app)

DATABASE = 'todos.db'

# Database helper functions
@contextmanager
def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row  # This allows accessing columns by name
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()

def init_db():
    """Create the database and table if they don't exist"""
    with get_db() as conn:
        conn.execute('''
            CREATE TABLE IF NOT EXISTS todos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                text TEXT NOT NULL,
                completed BOOLEAN NOT NULL DEFAULT 0,
                created_at TIMESTAMP NOT NULL
            )
        ''')
        print("Database initialized successfully!")

# Initialize database when app starts
init_db()

# Routes
@app.route('/todos', methods=['GET'])
def get_todos():
    """Get all todos"""
    with get_db() as conn:
        todos = conn.execute('SELECT * FROM todos ORDER BY created_at DESC').fetchall()
        return jsonify([dict(todo) for todo in todos])

@app.route('/todos', methods=['POST'])
def add_todo():
    """Add a new todo"""
    data = request.json
    text = data.get('text')
    
    if not text:
        return jsonify({'error': 'Text is required'}), 400
    
    with get_db() as conn:
        cursor = conn.execute(
            'INSERT INTO todos (text, completed, created_at) VALUES (?, ?, ?)',
            (text, False, datetime.now().isoformat())
        )
        todo_id = cursor.lastrowid
        
        # Fetch the newly created todo
        todo = conn.execute('SELECT * FROM todos WHERE id = ?', (todo_id,)).fetchone()
        return jsonify(dict(todo)), 201

@app.route('/todos/<int:todo_id>', methods=['PUT'])
def update_todo(todo_id):
    """Update a todo (text or completed status)"""
    data = request.json
    text = data.get('text')
    completed = data.get('completed')
    
    with get_db() as conn:
        # Build update query dynamically
        updates = []
        params = []
        
        if text is not None:
            updates.append('text = ?')
            params.append(text)
        
        if completed is not None:
            updates.append('completed = ?')
            params.append(1 if completed else 0)
        
        if not updates:
            return jsonify({'error': 'Nothing to update'}), 400
        
        params.append(todo_id)
        query = f'UPDATE todos SET {", ".join(updates)} WHERE id = ?'
        conn.execute(query, params)
        
        # Fetch and return updated todo
        todo = conn.execute('SELECT * FROM todos WHERE id = ?', (todo_id,)).fetchone()
        
        if todo:
            return jsonify(dict(todo))
        else:
            return jsonify({'error': 'Todo not found'}), 404

@app.route('/todos/<int:todo_id>', methods=['DELETE'])
def delete_todo(todo_id):
    """Delete a todo"""
    with get_db() as conn:
        conn.execute('DELETE FROM todos WHERE id = ?', (todo_id,))
        return jsonify({'message': 'Todo deleted successfully'}), 200

@app.route('/todos/clear-completed', methods=['DELETE'])
def clear_completed():
    """Delete all completed todos"""
    with get_db() as conn:
        conn.execute('DELETE FROM todos WHERE completed = 1')
        return jsonify({'message': 'All completed todos deleted'}), 200

@app.route('/todos/stats', methods=['GET'])
def get_stats():
    """Get statistics about todos"""
    with get_db() as conn:
        total = conn.execute('SELECT COUNT(*) as count FROM todos').fetchone()['count']
        completed = conn.execute('SELECT COUNT(*) as count FROM todos WHERE completed = 1').fetchone()['count']
        active = total - completed
        
        return jsonify({
            'total': total,
            'completed': completed,
            'active': active
        })

if __name__ == '__main__':
    app.run(debug=True, port=5000)