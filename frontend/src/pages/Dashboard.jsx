import { useEffect, useState } from 'react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'

const PRIORITIES = ['low', 'medium', 'high']

const priorityColor = {
  low:    '#34d399',
  medium: '#f59e0b',
  high:   '#f87171',
}

const priorityLabel = {
  low:    'Low',
  medium: 'Med',
  high:   'High',
}

export default function Dashboard() {
  const { user, logout } = useAuth()
  const [tasks, setTasks]       = useState([])
  const [title, setTitle]       = useState('')
  const [priority, setPriority] = useState('medium')
  const [dueDate, setDueDate]   = useState('')
  const [filter, setFilter]     = useState('all')
  const [editingId, setEditingId]       = useState(null)
  const [editingTitle, setEditingTitle] = useState('')

  useEffect(() => {
    api.get('/tasks').then(res => setTasks(res.data))
  }, [])

  const addTask = async () => {
    if (!title.trim()) return
    const body = { title, priority, dueDate: dueDate || null }
    const res = await api.post('/tasks', body)
    setTasks([res.data, ...tasks])
    setTitle('')
    setDueDate('')
    setPriority('medium')
  }

  const toggleTask = async (task) => {
    const res = await api.put(`/tasks/${task._id}`, { completed: !task.completed })
    setTasks(tasks.map(t => t._id === task._id ? res.data : t))
  }

  const deleteTask = async (id) => {
    await api.delete(`/tasks/${id}`)
    setTasks(tasks.filter(t => t._id !== id))
  }

  const startEdit = (task) => {
    setEditingId(task._id)
    setEditingTitle(task.title)
  }

  const saveEdit = async (id) => {
    if (!editingTitle.trim()) return
    const res = await api.put(`/tasks/${id}`, { title: editingTitle })
    setTasks(tasks.map(t => t._id === id ? res.data : t))
    setEditingId(null)
    setEditingTitle('')
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditingTitle('')
  }

  const changePriority = async (task) => {
    const next = PRIORITIES[(PRIORITIES.indexOf(task.priority) + 1) % 3]
    const res = await api.put(`/tasks/${task._id}`, { priority: next })
    setTasks(tasks.map(t => t._id === task._id ? res.data : t))
  }

  const filtered = tasks.filter(t => {
    if (filter === 'active') return !t.completed
    if (filter === 'done')   return t.completed
    if (filter === 'high')   return t.priority === 'high' && !t.completed
    return true
  })

  const total  = tasks.length
  const done   = tasks.filter(t => t.completed).length
  const active = total - done

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U'

  const formatDate = (dateStr) => {
    if (!dateStr) return null
    const d = new Date(dateStr)
    const today = new Date()
    today.setHours(0,0,0,0)
    const isOverdue = d < today
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    return { label, isOverdue }
  }

  return (
    <div className="dash-wrapper">
      <nav className="navbar">
        <div className="nav-brand">◈ Task<span>Flow</span></div>
        <div className="nav-user">
          <div className="nav-avatar">{initials}</div>
          <span className="nav-name">{user?.name}</span>
          <button className="btn-logout" onClick={logout}>Sign out</button>
        </div>
      </nav>

      <div className="dash-content">
        <div className="dash-header">
          <h1>Good work, <span>{user?.name?.split(' ')[0]}</span> 👋</h1>
          <p>Here's what's on your plate today.</p>
        </div>

        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-num accent">{total}</div>
            <div className="stat-label">Total Tasks</div>
          </div>
          <div className="stat-card">
            <div className="stat-num success">{done}</div>
            <div className="stat-label">Completed</div>
          </div>
          <div className="stat-card">
            <div className="stat-num muted">{active}</div>
            <div className="stat-label">Remaining</div>
          </div>
        </div>

        {/* Add Task Box */}
        <div className="add-task-card">
          <div className="add-task-row">
            <input
              className="add-task-input"
              value={title}
              onChange={e => setTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addTask()}
              placeholder="What needs to be done?"
            />
            <button className="btn-add" onClick={addTask}>+ Add</button>
          </div>
          <div className="add-task-meta">
            <div className="meta-group">
              <label>Priority</label>
              <div className="priority-select">
                {PRIORITIES.map(p => (
                  <button
                    key={p}
                    className={`priority-btn ${priority === p ? 'active' : ''}`}
                    style={{ '--pc': priorityColor[p] }}
                    onClick={() => setPriority(p)}
                  >
                    {priorityLabel[p]}
                  </button>
                ))}
              </div>
            </div>
            <div className="meta-group">
              <label>Due date</label>
              <input
                type="date"
                className="date-input"
                value={dueDate}
                onChange={e => setDueDate(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="filter-tabs">
          {[
            { key: 'all',    label: `All (${total})` },
            { key: 'active', label: `Active (${active})` },
            { key: 'done',   label: `Done (${done})` },
            { key: 'high',   label: '🔥 Urgent' },
          ].map(f => (
            <button
              key={f.key}
              className={`filter-tab ${filter === f.key ? 'active' : ''}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Task list */}
        <div className="task-list">
          {filtered.length === 0 && (
            <div className="empty-state">
              <div className="emoji">{filter === 'done' ? '🎉' : '📝'}</div>
              <p>{filter === 'done' ? 'No completed tasks yet!' : 'No tasks here. Add one above!'}</p>
            </div>
          )}

          {filtered.map(task => {
            const due = formatDate(task.dueDate)
            const isEditing = editingId === task._id

            return (
              <div key={task._id} className={`task-card ${task.completed ? 'done' : ''}`}>

                {/* Checkbox */}
                <div
                  className={`task-checkbox ${task.completed ? 'checked' : ''}`}
                  onClick={() => toggleTask(task)}
                />

                {/* Title or Edit input */}
                <div className="task-body">
                  {isEditing ? (
                    <input
                      className="edit-input"
                      value={editingTitle}
                      onChange={e => setEditingTitle(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') saveEdit(task._id)
                        if (e.key === 'Escape') cancelEdit()
                      }}
                      autoFocus
                    />
                  ) : (
                    <span
                      className="task-title"
                      onDoubleClick={() => !task.completed && startEdit(task)}
                      title="Double-click to edit"
                    >
                      {task.title}
                    </span>
                  )}

                  <div className="task-meta-row">
                    {/* Priority badge — click to cycle */}
                    <span
                      className="priority-badge"
                      style={{ '--pc': priorityColor[task.priority || 'medium'] }}
                      onClick={() => !task.completed && changePriority(task)}
                      title="Click to change priority"
                    >
                      {priorityLabel[task.priority || 'medium']}
                    </span>

                    {/* Due date */}
                    {due && (
                      <span className={`due-badge ${due.isOverdue && !task.completed ? 'overdue' : ''}`}>
                        📅 {due.label}{due.isOverdue && !task.completed ? ' — Overdue' : ''}
                      </span>
                    )}
                  </div>
                </div>

                {/* Edit / Save / Cancel buttons */}
                {isEditing ? (
                  <div className="edit-actions">
                    <button className="btn-save" onClick={() => saveEdit(task._id)}>Save</button>
                    <button className="btn-cancel" onClick={cancelEdit}>✕</button>
                  </div>
                ) : (
                  <button
                    className="btn-edit"
                    onClick={() => !task.completed && startEdit(task)}
                    title="Edit task"
                    disabled={task.completed}
                  >
                    ✎
                  </button>
                )}

                <button className="btn-delete" onClick={() => deleteTask(task._id)}>×</button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}