import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Box, 
  Avatar, 
  Typography, 
  TextField, 
  Button, 
  Paper, 
  Divider, 
  IconButton, 
  InputAdornment,
  FormControl,
  InputLabel,
  OutlinedInput,
  FormHelperText,
  CircularProgress
} from '@mui/material';
import { 
  Edit as EditIcon, 
  Save as SaveIcon, 
  Cancel as CancelIcon,
  Visibility,
  VisibilityOff,
  CameraAlt as CameraAltIcon
} from '@mui/icons-material';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { useAuth } from '../../contexts/AuthContext';
import { usersAPI } from '../../services/api';

const UserProfile = () => {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(user?.profilePicture || '');
  const [selectedFile, setSelectedFile] = useState(null);

  const validationSchema = Yup.object({
    name: Yup.string().required('Name is required'),
    username: Yup.string()
      .required('Username is required')
      .min(3, 'Username must be at least 3 characters')
      .max(20, 'Username must be at most 20 characters')
      .matches(
        /^[a-zA-Z0-9_]+$/,
        'Username can only contain letters, numbers, and underscores'
      ),
    email: Yup.string()
      .email('Invalid email address')
      .required('Email is required'),
    bio: Yup.string().max(200, 'Bio must be at most 200 characters'),
    currentPassword: Yup.string().when('newPassword', {
      is: (val) => !!val,
      then: Yup.string().required('Current password is required to change password'),
      otherwise: Yup.string()
    }),
    newPassword: Yup.string()
      .min(8, 'Password must be at least 8 characters')
      .matches(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/,
        'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
      ),
    confirmPassword: Yup.string()
      .oneOf([Yup.ref('newPassword'), null], 'Passwords must match')
  });

  const formik = useFormik({
    initialValues: {
      name: user?.name || '',
      username: user?.username || '',
      email: user?.email || '',
      bio: user?.bio || '',
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    },
    validationSchema,
    onSubmit: async (values) => {
      try {
        setLoading(true);
        
        // Prepare update data
        const updateData = {
          name: values.name,
          username: values.username,
          email: values.email,
          bio: values.bio
        };
        
        // Only include password fields if new password is provided
        if (values.newPassword) {
          updateData.currentPassword = values.currentPassword;
          updateData.newPassword = values.newPassword;
        }
        
        // Upload new avatar if selected
        if (selectedFile) {
          const formData = new FormData();
          formData.append('avatar', selectedFile);
          const uploadResponse = await usersAPI.uploadAvatar(formData);
          updateData.profilePicture = uploadResponse.data.url;
        }
        
        // Update user profile
        const response = await usersAPI.updateProfile(updateData);
        
        // Update auth context
        updateUser(response.data);
        
        // Reset form and exit edit mode
        formik.resetForm({
          values: {
            ...response.data,
            currentPassword: '',
            newPassword: '',
            confirmPassword: ''
          }
        });
        
        // Update avatar preview
        if (response.data.profilePicture) {
          setAvatarPreview(response.data.profilePicture);
        }
        
        setSelectedFile(null);
        setIsEditing(false);
        
      } catch (error) {
        console.error('Error updating profile:', error);
        const errorMessage = error.response?.data?.message || 'Failed to update profile';
        formik.setStatus({ error: errorMessage });
      } finally {
        setLoading(false);
      }
    }
  });

  const handleCancelEdit = () => {
    formik.resetForm({
      values: {
        name: user?.name || '',
        username: user?.username || '',
        email: user?.email || '',
        bio: user?.bio || '',
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      }
    });
    setSelectedFile(null);
    setAvatarPreview(user?.profilePicture || '');
    setIsEditing(false);
  };

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    if (file) {
      // Check file type
      if (!file.type.startsWith('image/')) {
        formik.setStatus({ error: 'Please select an image file' });
        return;
      }
      
      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        formik.setStatus({ error: 'Image size must be less than 5MB' });
        return;
      }
      
      setSelectedFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  if (!user) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 2 }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', mb: 4 }}>
          <Box sx={{ position: 'relative', mb: 2 }}>
            <Avatar 
              src={avatarPreview} 
              alt={user.name}
              sx={{ 
                width: 120, 
                height: 120, 
                fontSize: '3rem',
                border: '3px solid',
                borderColor: 'primary.main',
                bgcolor: 'primary.light',
                color: 'primary.contrastText'
              }}
            >
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </Avatar>
            
            {isEditing && (
              <label htmlFor="avatar-upload">
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
                <IconButton
                  color="primary"
                  aria-label="upload picture"
                  component="span"
                  sx={{
                    position: 'absolute',
                    bottom: 0,
                    right: 0,
                    bgcolor: 'background.paper',
                    '&:hover': {
                      bgcolor: 'action.hover',
                    },
                  }}
                >
                  <CameraAltIcon />
                </IconButton>
              </label>
            )}
          </Box>
          
          <Typography variant="h5" component="h1" gutterBottom>
            {user.name}
          </Typography>
          <Typography variant="subtitle1" color="text.secondary" gutterBottom>
            @{user.username}
          </Typography>
          
          {!isEditing ? (
            <Button
              variant="outlined"
              startIcon={<EditIcon />}
              onClick={() => setIsEditing(true)}
              sx={{ mt: 2 }}
            >
              Edit Profile
            </Button>
          ) : (
            <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
              <Button
                variant="contained"
                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                onClick={formik.handleSubmit}
                disabled={loading || !formik.dirty && !selectedFile}
              >
                Save Changes
              </Button>
              <Button
                variant="outlined"
                startIcon={<CancelIcon />}
                onClick={handleCancelEdit}
                disabled={loading}
              >
                Cancel
              </Button>
            </Box>
          )}
        </Box>
        
        {formik.status?.error && (
          <Box sx={{ mb: 3, p: 2, bgcolor: 'error.light', color: 'error.contrastText', borderRadius: 1 }}>
            {formik.status.error}
          </Box>
        )}
        
        <Divider sx={{ my: 3 }} />
        
        <Box component="form" onSubmit={formik.handleSubmit}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3, mb: 3 }}>
            <TextField
              fullWidth
              id="name"
              name="name"
              label="Full Name"
              value={formik.values.name}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.name && Boolean(formik.errors.name)}
              helperText={formik.touched.name && formik.errors.name}
              disabled={!isEditing || loading}
              variant={isEditing ? 'outlined' : 'standard'}
              InputProps={{
                readOnly: !isEditing,
                disableUnderline: !isEditing,
              }}
            />
            
            <TextField
              fullWidth
              id="username"
              name="username"
              label="Username"
              value={formik.values.username}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.username && Boolean(formik.errors.username)}
              helperText={formik.touched.username && formik.errors.username}
              disabled={!isEditing || loading}
              variant={isEditing ? 'outlined' : 'standard'}
              InputProps={{
                readOnly: !isEditing,
                disableUnderline: !isEditing,
                startAdornment: <InputAdornment position="start">@</InputAdornment>,
              }}
            />
            
            <TextField
              fullWidth
              id="email"
              name="email"
              label="Email Address"
              type="email"
              value={formik.values.email}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.email && Boolean(formik.errors.email)}
              helperText={formik.touched.email && formik.errors.email}
              disabled={!isEditing || loading}
              variant={isEditing ? 'outlined' : 'standard'}
              InputProps={{
                readOnly: !isEditing,
                disableUnderline: !isEditing,
              }}
            />
            
            <TextField
              fullWidth
              id="bio"
              name="bio"
              label="Bio"
              multiline
              rows={3}
              value={formik.values.bio}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.bio && Boolean(formik.errors.bio)}
              helperText={formik.touched.bio && formik.errors.bio}
              disabled={!isEditing || loading}
              variant={isEditing ? 'outlined' : 'standard'}
              InputProps={{
                readOnly: !isEditing,
                disableUnderline: !isEditing,
              }}
              sx={{ gridColumn: { xs: '1 / -1', md: '1 / -1' } }}
            />
          </Box>
          
          {isEditing && (
            <>
              <Typography variant="h6" gutterBottom sx={{ mt: 4, mb: 2 }}>
                Change Password
              </Typography>
              
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr 1fr' }, gap: 3, mb: 3 }}>
                <FormControl 
                  fullWidth 
                  variant="outlined"
                  error={formik.touched.currentPassword && Boolean(formik.errors.currentPassword)}
                >
                  <InputLabel htmlFor="current-password">Current Password</InputLabel>
                  <OutlinedInput
                    id="current-password"
                    name="currentPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={formik.values.currentPassword}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    disabled={loading}
                    endAdornment={
                      <InputAdornment position="end">
                        <IconButton
                          aria-label="toggle password visibility"
                          onClick={() => setShowPassword(!showPassword)}
                          edge="end"
                        >
                          {showPassword ? <VisibilityOff /> : <Visibility />}
                        </IconButton>
                      </InputAdornment>
                    }
                    label="Current Password"
                  />
                  {formik.touched.currentPassword && formik.errors.currentPassword && (
                    <FormHelperText>{formik.errors.currentPassword}</FormHelperText>
                  )}
                </FormControl>
                
                <FormControl 
                  fullWidth 
                  variant="outlined"
                  error={formik.touched.newPassword && Boolean(formik.errors.newPassword)}
                >
                  <InputLabel htmlFor="new-password">New Password</InputLabel>
                  <OutlinedInput
                    id="new-password"
                    name="newPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={formik.values.newPassword}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    disabled={loading}
                    label="New Password"
                  />
                  {formik.touched.newPassword && formik.errors.newPassword && (
                    <FormHelperText>{formik.errors.newPassword}</FormHelperText>
                  )}
                </FormControl>
                
                <FormControl 
                  fullWidth 
                  variant="outlined"
                  error={formik.touched.confirmPassword && Boolean(formik.errors.confirmPassword)}
                >
                  <InputLabel htmlFor="confirm-password">Confirm New Password</InputLabel>
                  <OutlinedInput
                    id="confirm-password"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    value={formik.values.confirmPassword}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    disabled={loading}
                    label="Confirm New Password"
                  />
                  {formik.touched.confirmPassword && formik.errors.confirmPassword && (
                    <FormHelperText>{formik.errors.confirmPassword}</FormHelperText>
                  )}
                </FormControl>
              </Box>
              
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 4 }}>
                <Button
                  variant="outlined"
                  color="error"
                  onClick={() => {
                    if (window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
                      // Handle account deletion
                      console.log('Account deletion requested');
                    }
                  }}
                >
                  Delete Account
                </Button>
                
                <Box>
                  <Button
                    variant="outlined"
                    onClick={handleCancelEdit}
                    disabled={loading}
                    sx={{ mr: 2 }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={loading || (!formik.dirty && !selectedFile && !formik.values.currentPassword)}
                    startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                  >
                    Save Changes
                  </Button>
                </Box>
              </Box>
            </>
          )}
        </Box>
      </Paper>
    </Box>
  );
};

export default UserProfile;
