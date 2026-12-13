import { createTheme } from '@mui/material/styles'

export const theme = createTheme({
  palette: {
    mode: 'dark',
    background: {
      default: '#000000',
      paper: '#0f0f0f',
    },
    primary: {
      main: '#ffffff',
      contrastText: '#000000',
    },
    secondary: {
      main: '#555555',
      contrastText: '#ffffff',
    },
    error: { main: '#d32f2f' },
    success: { main: '#388e3c' },
    warning: { main: '#f57c00' },
    text: {
      primary: '#f0f0f0',
      secondary: '#777777',
      disabled: '#444444',
    },
    divider: '#1e1e1e',
    action: {
      hover: 'rgba(255,255,255,0.05)',
      selected: 'rgba(255,255,255,0.1)',
    },
  },
  typography: {
    fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
  },
  shape: { borderRadius: 8 },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 500 },
        containedPrimary: {
          backgroundColor: '#ffffff',
          color: '#000000',
          '&:hover': { backgroundColor: '#e0e0e0' },
          '&.Mui-disabled': { backgroundColor: 'rgba(255,255,255,0.1)', color: '#555' },
        },
        outlinedPrimary: {
          borderColor: '#2a2a2a',
          color: '#f0f0f0',
          '&:hover': { borderColor: '#444', backgroundColor: 'rgba(255,255,255,0.03)' },
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: { backgroundImage: 'none' },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
          border: '1px solid #1e1e1e',
          backgroundColor: '#0f0f0f',
        },
      },
    },
    MuiTextField: {
      defaultProps: { variant: 'outlined', size: 'small' },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-notchedOutline': { borderColor: '#2a2a2a' },
          '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#444' },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#fff' },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: { color: '#777', '&.Mui-focused': { color: '#fff' } },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          '&.Mui-selected': {
            backgroundColor: '#ffffff !important',
            color: '#000000',
            '& .MuiListItemIcon-root': { color: '#000000' },
            '&:hover': { backgroundColor: '#e0e0e0 !important' },
          },
          '&:hover': { backgroundColor: 'rgba(255,255,255,0.05)' },
        },
      },
    },
    MuiListItemIcon: {
      styleOverrides: {
        root: { color: '#777777', minWidth: 36 },
      },
    },
    MuiDivider: {
      styleOverrides: { root: { borderColor: '#1e1e1e' } },
    },
    MuiSwitch: {
      styleOverrides: {
        switchBase: {
          '&.Mui-checked': {
            color: '#fff',
            '& + .MuiSwitch-track': { backgroundColor: '#444' },
          },
        },
        track: { backgroundColor: '#333' },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: { backgroundColor: '#0f0f0f', border: '1px solid #2a2a2a' },
      },
    },
    MuiChip: {
      styleOverrides: { root: { borderRadius: 4 } },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { backgroundColor: '#1a1a1a', border: '1px solid #2a2a2a', color: '#f0f0f0' },
      },
    },
    MuiCssBaseline: {
      styleOverrides: `
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #0a0a0a; }
        ::-webkit-scrollbar-thumb { background: #2a2a2a; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #3a3a3a; }
      `,
    },
  },
})
