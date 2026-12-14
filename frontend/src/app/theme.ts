import { createTheme, alpha } from '@mui/material/styles'

const brand = {
  50:  '#edfaf4',
  100: '#d2f3e3',
  200: '#a8e6cb',
  300: '#6dd1ab',
  400: '#36b589',
  500: '#1a9970',
  600: '#127a58',
  700: '#0f6248',
  800: '#0d4f3b',
  900: '#0a3d2e',
}

export default createTheme({
  palette: {
    mode: 'light',
    primary: {
      main:        brand[600],
      light:       brand[400],
      dark:        brand[800],
      contrastText: '#ffffff',
    },
    secondary: {
      main:        '#6366f1',
      light:       '#a5b4fc',
      dark:        '#4338ca',
      contrastText: '#ffffff',
    },
    success: {
      main:  '#16a34a',
      light: '#bbf7d0',
    },
    error: {
      main:  '#dc2626',
      light: '#fee2e2',
    },
    warning: {
      main:  '#d97706',
      light: '#fef3c7',
    },
    info: {
      main:  '#0284c7',
      light: '#e0f2fe',
    },
    background: {
      default: '#f8fafc',
      paper:   '#ffffff',
    },
    text: {
      primary:   '#0f172a',
      secondary: '#475569',
      disabled:  '#94a3b8',
    },
    divider: '#e2e8f0',
  },

  shape: { borderRadius: 10 },

  typography: {
    fontFamily: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
    fontWeightRegular: 400,
    fontWeightMedium:  500,
    fontWeightBold:    700,
    h1: { fontSize: '1.875rem', fontWeight: 700, lineHeight: 1.2, letterSpacing: '-0.02em' },
    h2: { fontSize: '1.25rem',  fontWeight: 700, lineHeight: 1.3, letterSpacing: '-0.01em' },
    h3: { fontSize: '1rem',     fontWeight: 600, lineHeight: 1.4 },
    body1: { fontSize: '0.9375rem', lineHeight: 1.6 },
    body2: { fontSize: '0.875rem',  lineHeight: 1.5 },
    caption: { fontSize: '0.75rem', lineHeight: 1.4, color: '#64748b' },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.01em' },
  },

  components: {
    MuiCssBaseline: {
      styleOverrides: `
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
        *, *::before, *::after { box-sizing: border-box; }
        body { margin: 0; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `,
    },

    MuiAppBar: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          backgroundColor: brand[800],
          borderBottom: `1px solid ${brand[900]}`,
        },
      },
    },

    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: {
          borderRadius: 8,
          padding: '7px 16px',
          fontSize: '0.875rem',
          transition: 'all 0.15s ease',
        },
        contained: ({ theme }) => ({
          '&:hover': {
            transform: 'translateY(-1px)',
            boxShadow: `0 4px 12px ${alpha(theme.palette.primary.main, 0.3)}`,
          },
        }),
        outlined: {
          borderWidth: '1.5px',
          '&:hover': { borderWidth: '1.5px' },
        },
        sizeSmall: { padding: '4px 12px', fontSize: '0.8125rem' },
      },
    },

    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: {
        root: {
          border: '1px solid #e2e8f0',
          backgroundImage: 'none',
        },
        rounded: { borderRadius: 12 },
      },
    },

    MuiCard: {
      styleOverrides: {
        root: {
          border: '1px solid #e2e8f0',
          borderRadius: 12,
          boxShadow: '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.06)',
        },
      },
    },

    MuiTextField: {
      defaultProps: { size: 'small', fullWidth: true },
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            borderRadius: 8,
            backgroundColor: '#ffffff',
            '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: brand[500] },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: brand[600],
              borderWidth: 2,
            },
          },
        },
      },
    },

    MuiSelect: {
      styleOverrides: {
        root: { borderRadius: 8 },
      },
    },

    MuiTableHead: {
      styleOverrides: {
        root: {
          '& .MuiTableCell-head': {
            fontWeight: 600,
            fontSize: '0.8125rem',
            color: '#475569',
            backgroundColor: '#f8fafc',
            borderBottom: '1px solid #e2e8f0',
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
          },
        },
      },
    },

    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:hover': { backgroundColor: '#f8fafc' },
          '&:last-child td': { borderBottom: 0 },
        },
      },
    },

    MuiTableCell: {
      styleOverrides: {
        root: {
          borderColor: '#f1f5f9',
          padding: '10px 16px',
          fontSize: '0.875rem',
        },
      },
    },

    MuiChip: {
      defaultProps: { size: 'small' },
      styleOverrides: {
        root: { fontWeight: 600, borderRadius: 6 },
        sizeSmall: { fontSize: '0.75rem', height: 22 },
      },
    },

    MuiAlert: {
      styleOverrides: {
        root: { borderRadius: 8, fontSize: '0.875rem' },
      },
    },

    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 16, border: '1px solid #e2e8f0' },
      },
    },

    MuiDialogTitle: {
      styleOverrides: {
        root: { fontWeight: 700, fontSize: '1.0625rem', paddingBottom: 8 },
      },
    },

    MuiTabs: {
      styleOverrides: {
        indicator: { height: 3, borderRadius: '3px 3px 0 0' },
      },
    },

    MuiTab: {
      styleOverrides: {
        root: { fontSize: '0.875rem', fontWeight: 500, minHeight: 48 },
      },
    },

    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: '#1e293b',
          fontSize: '0.75rem',
          borderRadius: 6,
          padding: '5px 10px',
        },
        arrow: { color: '#1e293b' },
      },
    },

    MuiLinearProgress: {
      styleOverrides: {
        root: { borderRadius: 4, height: 6 },
      },
    },

    MuiBadge: {
      styleOverrides: {
        badge: { fontWeight: 700, fontSize: '0.65rem' },
      },
    },

    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          '&.Mui-selected': {
            backgroundColor: alpha(brand[600], 0.1),
            '&:hover': { backgroundColor: alpha(brand[600], 0.15) },
          },
        },
      },
    },

    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          transition: 'background 0.15s',
        },
      },
    },
  },
})
