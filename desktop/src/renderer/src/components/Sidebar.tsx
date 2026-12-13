import Box from '@mui/material/Box'
import Drawer from '@mui/material/Drawer'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import Divider from '@mui/material/Divider'
import Typography from '@mui/material/Typography'
import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, Monitor, Cable, ShieldCheck,
  Activity, Lock, Settings, LogOut,
} from 'lucide-react'
import { useStore } from '../store/useStore'

const NAV = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/my-devices', icon: Monitor, label: 'My Devices' },
  { to: '/connect', icon: Cable, label: 'Connect to PC' },
  { to: '/authorized', icon: ShieldCheck, label: 'Authorized Devices' },
  { to: '/sessions', icon: Activity, label: 'Active Sessions' },
  { to: '/security', icon: Lock, label: 'Security' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

const DRAWER_W = 220

export default function Sidebar() {
  const { device, pendingRequests, logout } = useStore()

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: DRAWER_W,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: DRAWER_W,
          boxSizing: 'border-box',
          bgcolor: 'background.paper',
          borderRight: '1px solid',
          borderColor: 'divider',
          position: 'relative',
        },
      }}
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <List disablePadding sx={{ flex: 1, px: 1, py: 1 }}>
          {NAV.map(({ to, icon: Icon, label }) => (
            <ListItem key={to} disablePadding sx={{ mb: 0.25 }}>
              <NavLink
                to={to}
                end={to === '/'}
                style={{ width: '100%', textDecoration: 'none', color: 'inherit' }}
              >
                {({ isActive }) => (
                  <ListItemButton selected={isActive} sx={{ py: 0.875 }}>
                    <ListItemIcon sx={{ minWidth: 32 }}>
                      <Icon size={15} style={{ color: isActive ? '#000' : '#666' }} />
                    </ListItemIcon>
                    <ListItemText
                      primary={label}
                      primaryTypographyProps={{
                        fontSize: '0.8125rem',
                        fontWeight: isActive ? 600 : 400,
                        color: isActive ? '#000' : '#ccc',
                      }}
                    />
                    {label === 'Dashboard' && pendingRequests.length > 0 && (
                      <Box
                        sx={{
                          bgcolor: '#f57c00',
                          color: '#fff',
                          borderRadius: '50%',
                          width: 18,
                          height: 18,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.5625rem',
                          fontWeight: 700,
                          flexShrink: 0,
                        }}
                      >
                        {pendingRequests.length}
                      </Box>
                    )}
                  </ListItemButton>
                )}
              </NavLink>
            </ListItem>
          ))}
        </List>

        <Divider />

        <Box sx={{ p: 1.5 }}>
          <Box
            sx={{
              mb: 1,
              p: 1.5,
              bgcolor: 'rgba(255,255,255,0.03)',
              borderRadius: 1,
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Typography
              sx={{
                display: 'block',
                fontSize: '0.75rem',
                fontWeight: 500,
                color: 'text.primary',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {device?.name}
            </Typography>
            <Typography sx={{ fontSize: '0.625rem', color: 'text.disabled' }}>
              ID: {device?.id.slice(0, 8)}
            </Typography>
          </Box>

          <ListItemButton onClick={logout} sx={{ borderRadius: 1, py: 0.75 }}>
            <ListItemIcon sx={{ minWidth: 28 }}>
              <LogOut size={13} style={{ color: '#555' }} />
            </ListItemIcon>
            <ListItemText
              primary="Reset Device"
              primaryTypographyProps={{ fontSize: '0.75rem', color: '#555' }}
            />
          </ListItemButton>
        </Box>
      </Box>
    </Drawer>
  )
}
