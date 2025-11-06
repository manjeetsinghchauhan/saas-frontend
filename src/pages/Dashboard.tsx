import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Users, FolderOpen } from 'lucide-react';
import { userAPI, projectAPI, permissionsAPI, rolesAPI, userProjectAPI } from '../services/api';

interface User {
  id: string;
  name?: string;
  display_name?: string;
  email: string;
  role?: string;
}

interface Project {
  id: number;
  name: string;
  description?: string;
  status?: string;
  memberCount?: number;
}

interface ProjectMember {
  id: string;
  user_id: string;
  name?: string;
  display_name?: string;
  email: string;
  role?: string;
}

interface Permission {
  id: string;
  role_id: number;
  module: string;
  view: boolean;
  add: boolean;
  edit: boolean;
  delete: boolean;
}

interface UserPermissions {
  user: {
    id: string;
    email: string;
    display_name: string;
    role_id: number;
    tenant_id: string;
  };
  role: {
    id: number;
    name: string;
  };
  permissions: Permission[];
}

interface Role {
  id: number;
  name: string;
}

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const [userCount, setUserCount] = useState<number>(0);
  const [projectCount, setProjectCount] = useState<number>(0);
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectMembers, setProjectMembers] = useState<{ [projectId: number]: ProjectMember[] }>({});
  const [showUsersList, setShowUsersList] = useState(false);
  const [showProjectsList, setShowProjectsList] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [permissions, setPermissions] = useState<UserPermissions | null>(null);
  const [permissionsLoading, setPermissionsLoading] = useState(true);
  const [showAddProjectModal, setShowAddProjectModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [addingProject, setAddingProject] = useState(false);
  const [showAddUserModal, setShowAddUserModal] = useState(false);
  const [newUserData, setNewUserData] = useState({
    name: '',
    email: '',
    password: '',
    roleId: 1
  });
  const [addingUser, setAddingUser] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [showAssignUserProjectModal, setShowAssignUserProjectModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [assignmentSuccess, setAssignmentSuccess] = useState<string>('');
  const [showProjectUsersModal, setShowProjectUsersModal] = useState(false);
  const [selectedProjectForUsers, setSelectedProjectForUsers] = useState<Project | null>(null);

  // Auto-load counts and permissions when dashboard loads
  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      setPermissionsLoading(true);
      setRolesLoading(true);
      setError('');
      
      // Load permissions first
      await loadUserPermissions();
      
      // Load roles
      await loadRoles();
      
      // Load counts
      await loadCounts();
      
    } catch (err) {
      console.error('Error loading dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
      setPermissionsLoading(false);
      setRolesLoading(false);
    }
  };

  const loadUserPermissions = async () => {
    try {
      const response = await permissionsAPI.getUserPermissions();
      
      if (response.data.success && response.data.data) {
        setPermissions(response.data.data);
      } else {
        console.error('Permissions API returned error:', response.data.message);
      }
    } catch (err) {
      console.error('Error loading user permissions:', err);
      // Don't throw error here, just log it
    }
  };

  const loadRoles = async () => {
    try {
      const response = await rolesAPI.getRoles();
      if (response.data.success && response.data.data) {
        setRoles(response.data.data);
      } else {
        console.error('Roles API returned error:', response.data.message);
      }
    } catch (err) {
      console.error('Error loading roles:', err);
    }
  };

  const loadCounts = async () => {
    try {
      // Load users count
      const usersResponse = await userAPI.getUsers();
      
      // Handle different response structures
      let usersData: User[] = [];
      if (Array.isArray(usersResponse.data)) {
        usersData = usersResponse.data;
      } else if (usersResponse.data && Array.isArray(usersResponse.data.users)) {
        usersData = usersResponse.data.users;
      } else if (usersResponse.data && Array.isArray(usersResponse.data.data)) {
        usersData = usersResponse.data.data;
      }
      
      setUsers(usersData);
      setUserCount(usersData.length);

      // Load projects count
      const projectsResponse = await projectAPI.getProjects();
      
      // Handle different response structures
      let projectsData: Project[] = [];
      if (Array.isArray(projectsResponse.data)) {
        projectsData = projectsResponse.data;
      } else if (projectsResponse.data && Array.isArray(projectsResponse.data.projects)) {
        projectsData = projectsResponse.data.projects;
      } else if (projectsResponse.data && Array.isArray(projectsResponse.data.data)) {
        projectsData = projectsResponse.data.data;
      }
      
      setProjects(projectsData);
      setProjectCount(projectsData.length);
      
      // Load project members for each project
      await loadProjectMembers(projectsData);
      
    } catch (err) {
      console.error('Error loading counts:', err);
      throw err;
    }
  };

  const loadProjectMembers = async (projectsData: Project[]) => {
    try {
      const membersData: { [projectId: number]: ProjectMember[] } = {};
      
      // Fetch members for each project
      for (const project of projectsData) {
        try {
          const response = await projectAPI.getProjectMembers(project.id);
          if (response.data.success && response.data.data) {
            // For each member, try to get full user details
            const membersWithDetails = await Promise.all(
              response.data.data.map(async (member: any) => {
                try {
                  // Try to get full user details using user_id
                  const userResponse = await userAPI.getUser(member.user_id);
                  if (userResponse.data.success && userResponse.data.data) {
                    return {
                      id: member.id,
                      user_id: member.user_id,
                      name: userResponse.data.data.name,
                      display_name: userResponse.data.data.display_name,
                      email: userResponse.data.data.email,
                      role: member.role || userResponse.data.data.role
                    };
                  }
                } catch (err) {
                  // Could not fetch full details for user, using member data
                }
                
                // Fallback to member data if user details fetch fails
                return {
                  id: member.id,
                  user_id: member.user_id,
                  name: member.name,
                  display_name: member.display_name,
                  email: member.email,
                  role: member.role
                };
              })
            );
            
            membersData[project.id] = membersWithDetails;
          } else {
            membersData[project.id] = [];
          }
        } catch (err) {
          console.error(`Error loading members for project ${project.id}:`, err);
          membersData[project.id] = [];
        }
      }
      
      setProjectMembers(membersData);
      
      // Update projects with member counts
      const projectsWithCounts = projectsData.map(project => ({
        ...project,
        memberCount: membersData[project.id]?.length || 0
      }));
      
      setProjects(projectsWithCounts);
      
    } catch (err) {
      console.error('Error loading project members:', err);
    }
  };

  // Helper functions to check permissions
  const hasPermission = (module: string, action: 'view' | 'add' | 'edit' | 'delete'): boolean => {
    if (!permissions) return false;
    
    const modulePermission = permissions.permissions.find(p => p.module === module);
    return modulePermission ? modulePermission[action] : false;
  };

  const canViewUsers = () => hasPermission('user', 'view');
  const canAddUsers = () => hasPermission('user', 'add');
  const canViewProjects = () => hasPermission('project', 'view');
  const canAddProjects = () => hasPermission('project', 'add');

  const handleUsersClick = () => {
    if (canViewUsers()) {
      setShowUsersList(!showUsersList);
      setShowProjectsList(false);
    }
  };

  const handleProjectsClick = () => {
    if (canViewProjects()) {
      setShowProjectsList(!showProjectsList);
      setShowUsersList(false);
    }
  };

  const closeUsersList = () => setShowUsersList(false);
  const closeProjectsList = () => setShowProjectsList(false);

  const handleAddProject = async () => {
    if (!newProjectName.trim()) {
      setError('Project name is required');
      return;
    }

    try {
      setAddingProject(true);
      setError('');
      
      const response = await projectAPI.createProject({ name: newProjectName.trim() });
      
      if (response.data.success) {
        // Close modal and reset form
        setShowAddProjectModal(false);
        setNewProjectName('');
        
        // Refresh project count and list
        await loadCounts();
        
        // Show success message (you can add a toast notification here)
        console.log('Project created successfully!');
      } else {
        setError(response.data.message || 'Failed to create project');
      }
    } catch (err: any) {
      console.error('Error creating project:', err);
      setError(err.response?.data?.message || 'Failed to create project');
    } finally {
      setAddingProject(false);
    }
  };

  const openAddProjectModal = () => {
    setShowAddProjectModal(true);
    setNewProjectName('');
    setError('');
  };

  const closeAddProjectModal = () => {
    setShowAddProjectModal(false);
    setNewProjectName('');
    setError('');
  };

  const handleAddUser = async () => {
    if (!newUserData.name.trim() || !newUserData.email.trim() || !newUserData.password.trim()) {
      setError('All fields are required');
      return;
    }

    if (newUserData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    // Prevent creating users with org_admin role
    const selectedRole = roles.find(r => r.id === newUserData.roleId);
    if (selectedRole && selectedRole.name === 'org_admin') {
      setError('Cannot create users with org_admin role');
      return;
    }

    try {
      setAddingUser(true);
      setError('');
      
      const response = await userAPI.createUser({
        name: newUserData.name.trim(),
        email: newUserData.email.trim(),
        password: newUserData.password,
        roleId: newUserData.roleId
      });
      
      console.log('User created:', response.data);
      
      if (response.data.success) {
        // Close modal and reset form
        setShowAddUserModal(false);
        setNewUserData({ 
          name: '', 
          email: '', 
          password: '', 
          roleId: roles.length > 0 ? roles.find(r => r.name !== 'org_admin')?.id || 1 : 1 
        });
        
        // Refresh user count and list
        await loadCounts();
        
        // Show success message
        console.log('User created successfully!');
      } else {
        setError(response.data.message || 'Failed to create user');
      }
    } catch (err: any) {
      console.error('Error creating user:', err);
      setError(err.response?.data?.message || 'Failed to create user');
    } finally {
      setAddingUser(false);
    }
  };

  const openAddUserModal = () => {
    setShowAddUserModal(true);
    setNewUserData({ 
      name: '', 
      email: '', 
      password: '', 
      roleId: roles.length > 0 ? roles.find(r => r.name !== 'org_admin')?.id || 1 : 1 
    });
    setError('');
  };

  const closeAddUserModal = () => {
    setShowAddUserModal(false);
    setNewUserData({ 
      name: '', 
      email: '', 
      password: '', 
      roleId: roles.length > 0 ? roles.find(r => r.name !== 'org_admin')?.id || 1 : 1 
    });
    setError('');
  };

  const handleUserInputChange = (field: string, value: string | number) => {
    setNewUserData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleAssignUserToProject = async () => {
    if (!selectedUser || !selectedProject) {
      setError('Please select both user and project');
      return;
    }

    try {
      setError('');
      
      const response = await userProjectAPI.assignUserToProject({
        userId: selectedUser.id,
        projectId: selectedProject.id
      });
      
      console.log('User assigned to project:', response.data);
      
      if (response.data.success) {
        // Show success message but keep modal open
        setAssignmentSuccess('User assigned to project successfully!');
        setError('');
        
        // Clear selections for next assignment
        setSelectedUser(null);
        setSelectedProject(null);
        
        // Refresh project members to update counts
        await loadCounts();
        
        // Show success message
        console.log('User assigned to project successfully!');
      } else {
        setError(response.data.message || 'Failed to assign user to project');
      }
    } catch (err: any) {
      console.error('Error assigning user to project:', err);
      setError(err.response?.data?.message || 'Failed to assign user to project');
    }
  };

  const openAssignUserProjectModal = () => {
    setShowAssignUserProjectModal(true);
    setSelectedUser(null);
    setSelectedProject(null);
    setError('');
    setAssignmentSuccess(''); // Clear previous success message
  };

  const closeAssignUserProjectModal = () => {
    setShowAssignUserProjectModal(false);
    setSelectedUser(null);
    setSelectedProject(null);
    setError('');
    setAssignmentSuccess(''); // Clear success message on close
  };

  const openProjectUsersModal = (project: Project) => {
    setSelectedProjectForUsers(project);
    setShowProjectUsersModal(true);
  };

  const closeProjectUsersModal = () => {
    setShowProjectUsersModal(false);
    setSelectedProjectForUsers(null);
  };

  const handleRemoveUserFromProject = async (userId: string, projectId: number) => {
    if (!window.confirm(`Are you sure you want to remove this user from the project?`)) {
      return;
    }

    try {
      setError('');
      
      const response = await userProjectAPI.removeUserFromProject(userId, projectId);
      
      if (response.data.success) {
        // Refresh project members to update counts
        await loadCounts();
        
        // Show success message
        console.log('User removed from project successfully!');
      } else {
        console.error('Failed to remove user from project:', response.data.message);
      }
    } catch (err: any) {
      console.error('Error removing user from project:', err);
    }
  };

  if (loading || permissionsLoading || rolesLoading) {
    return (
      <div className="dashboard">
        <div className="dashboard-header">
          <h1>Welcome back, {user?.display_name || user?.name || user?.email || 'User'}!</h1>
        </div>
        <div className="loading">Loading dashboard data...</div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Welcome back, {user?.display_name || user?.name || user?.email || 'User'}!</h1>
        {error && <div className="error-message">{error}</div>}
        {assignmentSuccess && <div className="success-message">{assignmentSuccess}</div>}
      </div>
      
      <div className="dashboard-cards">
        <div className="card">
          <div className="card-icon">
            <Users size={24} />
          </div>
          <div className="card-content">
            <h3>Total Users</h3>
            <p className="count">{userCount}</p>
            <div className="card-actions">
              {canViewUsers() && (
                <button className="btn btn-primary" onClick={handleUsersClick}>
                  View Users
                </button>
              )}
              {canAddUsers() && (
                <button className="btn btn-secondary" onClick={openAddUserModal}>
                  Add User
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-icon">
            <FolderOpen size={24} />
          </div>
          <div className="card-content">
            <h3>Total Projects</h3>
            <p className="count">{projectCount}</p>
            <div className="card-actions">
              {canViewProjects() && (
                <button className="btn btn-primary" onClick={handleProjectsClick}>
                  View Projects
                </button>
              )}
              {canAddProjects() && (
                <button className="btn btn-secondary" onClick={openAddProjectModal}>
                  Add Project
                </button>
              )}
              {canAddProjects() && (
                <button className="btn btn-secondary" onClick={openAssignUserProjectModal}>
                  Assign User to Project
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Permissions Section */}
      {permissions && (
        <div className="permissions-section">
          <h3>Your Permissions</h3>
          <div className="permissions-grid">
            <div className="permission-card">
              <h4>Role: {permissions.role.name}</h4>
              <p>User: {permissions.user.display_name}</p>
              <p>Email: {permissions.user.email}</p>
            </div>
            <div className="permission-card">
              <h4>Module Permissions</h4>
              <div className="permission-list">
                {permissions.permissions.map((permission) => (
                  <div key={permission.id} className="permission-item">
                    <span className="module-name">{permission.module}</span>
                    <div className="permission-badges">
                      {permission.view && <span className="badge badge-view">View</span>}
                      {permission.add && <span className="badge badge-add">Add</span>}
                      {permission.edit && <span className="badge badge-edit">Edit</span>}
                      {permission.delete && <span className="badge badge-delete">Delete</span>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {showUsersList && canViewUsers() && (
        <div className="list-overlay">
          <div className="list-container">
            <div className="list-header">
              <h3>Users ({userCount})</h3>
              <button className="close-btn" onClick={closeUsersList}>×</button>
            </div>
            <div className="list-content">
              {users.length > 0 ? (
                users.map((user) => (
                  <div key={user.id} className="list-item">
                    <div className="item-info">
                      <strong>{user.display_name || user.name || 'No Name'}</strong>
                      <span>{user.email}</span>
                      {user.role && <span className="role">{user.role}</span>}
                    </div>
                  </div>
                ))
              ) : (
                <div className="no-data">No users found</div>
              )}
            </div>
          </div>
        </div>
      )}

      {showProjectsList && canViewProjects() && (
        <div className="list-overlay">
          <div className="list-container">
            <div className="list-header">
              <h3>Projects ({projectCount})</h3>
              <button className="close-btn" onClick={closeProjectsList}>×</button>
            </div>
            <div className="list-content">
              {projects.length > 0 ? (
                projects.map((project) => (
                  <div key={project.id} className="list-item">
                    <div className="item-info">
                      <strong>{project.name || 'No Name'}</strong>
                      {project.description && <span>{project.description}</span>}
                      {project.status && <span className="status">{project.status}</span>}
                    </div>
                    <div className="item-actions">
                      <span className="member-count">
                        {project.memberCount || 0} {project.memberCount === 1 ? 'member' : 'members'}
                      </span>
                      <button 
                        className="btn btn-primary btn-sm" 
                        onClick={() => openProjectUsersModal(project)}
                      >
                        View Members
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="no-data">No projects found</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Project Modal */}
      {showAddProjectModal && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3>Add New Project</h3>
              <button className="close-btn" onClick={closeAddProjectModal}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label htmlFor="projectName">Project Name</label>
                <input
                  type="text"
                  id="projectName"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="Enter project name"
                  className="form-input"
                  disabled={addingProject}
                />
              </div>
              {error && <div className="error-message">{error}</div>}
            </div>
            <div className="modal-actions">
              <button 
                className="btn btn-secondary" 
                onClick={closeAddProjectModal}
                disabled={addingProject}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleAddProject}
                disabled={addingProject || !newProjectName.trim()}
              >
                {addingProject ? 'Creating...' : 'Create Project'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddUserModal && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3>Add New User</h3>
              <button className="close-btn" onClick={closeAddUserModal}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label htmlFor="userName">Name</label>
                <input
                  type="text"
                  id="userName"
                  value={newUserData.name}
                  onChange={(e) => handleUserInputChange('name', e.target.value)}
                  placeholder="Enter user name"
                  className="form-input"
                  disabled={addingUser}
                />
              </div>
              <div className="form-group">
                <label htmlFor="userEmail">Email</label>
                <input
                  type="email"
                  id="userEmail"
                  value={newUserData.email}
                  onChange={(e) => handleUserInputChange('email', e.target.value)}
                  placeholder="Enter user email"
                  className="form-input"
                  disabled={addingUser}
                />
              </div>
              <div className="form-group">
                <label htmlFor="userPassword">Password</label>
                <input
                  type="password"
                  id="userPassword"
                  value={newUserData.password}
                  onChange={(e) => handleUserInputChange('password', e.target.value)}
                  placeholder="Enter user password"
                  className="form-input"
                  disabled={addingUser}
                />
              </div>
              <div className="form-group">
                <label htmlFor="userRole">Role</label>
                <select
                  id="userRole"
                  value={newUserData.roleId}
                  onChange={(e) => handleUserInputChange('roleId', parseInt(e.target.value, 10))}
                  className="form-input"
                  disabled={addingUser}
                >
                  {roles
                    .filter(role => role.name !== 'org_admin')
                    .map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </option>
                    ))}
                </select>
              </div>
              {error && <div className="error-message">{error}</div>}
            </div>
            <div className="modal-actions">
              <button 
                className="btn btn-secondary" 
                onClick={closeAddUserModal}
                disabled={addingUser}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleAddUser}
                disabled={addingUser || !newUserData.name.trim() || !newUserData.email.trim() || !newUserData.password.trim() || newUserData.password.length < 6}
              >
                {addingUser ? 'Creating...' : 'Create User'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign User to Project Modal */}
      {showAssignUserProjectModal && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3>Assign User to Project</h3>
              <button className="close-btn" onClick={closeAssignUserProjectModal}>×</button>
            </div>
            <div className="modal-content">
              <div className="form-group">
                <label htmlFor="projectSelect">Select Project</label>
                <select
                  id="projectSelect"
                  value={selectedProject?.id || ''}
                  onChange={(e) => {
                    const project = projects.find(p => p.id === parseInt(e.target.value, 10));
                    setSelectedProject(project || null);
                  }}
                  className="form-input"
                >
                  <option value="">Choose a project...</option>
                  {projects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="form-group">
                <label htmlFor="userSelect">Select User to Assign</label>
                <select
                  id="userSelect"
                  value={selectedUser?.id || ''}
                  onChange={(e) => {
                    const user = users.find(u => u.id === e.target.value);
                    setSelectedUser(user || null);
                  }}
                  className="form-input"
                >
                  <option value="">Choose a user...</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.display_name || user.name || 'No Name'} ({user.email})
                    </option>
                  ))}
                </select>
              </div>
              
              {error && <div className="error-message">{error}</div>}
              {assignmentSuccess && <div className="success-message">{assignmentSuccess}</div>}
            </div>
            <div className="modal-actions">
              <button 
                className="btn btn-secondary" 
                onClick={closeAssignUserProjectModal}
              >
                Cancel
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleAssignUserToProject}
                disabled={!selectedUser || !selectedProject}
              >
                Assign User to Project
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Project Users Modal */}
      {showProjectUsersModal && selectedProjectForUsers && (
        <div className="modal-overlay">
          <div className="modal-container">
            <div className="modal-header">
              <h3>Project Members - {selectedProjectForUsers.name}</h3>
              <button className="close-btn" onClick={closeProjectUsersModal}>×</button>
            </div>
            <div className="modal-content">
              {projectMembers[selectedProjectForUsers.id] && projectMembers[selectedProjectForUsers.id].length > 0 ? (
                <div className="users-list">
                  {projectMembers[selectedProjectForUsers.id].map((member) => (
                    <div key={member.id} className="user-item">
                      <div className="user-info">
                        <strong>{member.display_name || member.name || 'No Name'}</strong>
                        <span>{member.email}</span>
                        {member.role && <span className="role">{member.role}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="no-data">No members assigned to this project</div>
              )}
            </div>
            <div className="modal-actions">
              <button 
                className="btn btn-secondary" 
                onClick={closeProjectUsersModal}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard; 