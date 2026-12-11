import { Poppins } from 'next/font/google';
import type { Config } from 'tailwindcss';
import colors from 'tailwindcss/colors';

const config = {
  darkMode: ['class'],
  content: ['./pages/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  prefix: '',
  theme: {
  	container: {
  		center: true,
  		padding: '2rem',
  		screens: {
  			'2xl': '1400px'
  		}
  	},
  	extend: {
  		// The dashboard sidebar docks at this width; below it the header hamburger opens it
  		// as a sheet. Keep in sync with MOBILE_BREAKPOINT in src/hooks/use-mobile.tsx.
  		screens: {
  			sidebar: '1200px'
  		},
  		fontFamily: {
  			sans: ['var(--font-outfit)', 'var(--font-jakarta)', 'var(--font-devanagari)', 'sans-serif'],
  			/* Young Serif, loaded in app/layout.tsx. globals.css applies it to h1-h6; the
  			   utility exists for heading-like text that is not a heading element. */
  			heading: ['var(--font-heading)', 'Georgia', 'serif']
  		},
  		colors: {
  			violet: {
                    ...colors.violet,
  				DEFAULT: 'hsl(var(--violet))'
  			},
  			blue: {
                    ...colors.blue,
  				DEFAULT: 'hsl(var(--blue))'
  			},
  			cyan: {
                    ...colors.cyan,
  				DEFAULT: 'hsl(var(--cyan))'
  			},
  			/**
  			 * Taxi yellow and night-road navy: the public site's own palette.
  			 *
  			 * Fixed hex rather than CSS variables because these are brand colours, not theme
  			 * tokens - a taxi is yellow in dark mode too. The admin and the rest of the app keep
  			 * using the `--primary` / `--foreground` tokens; nothing existing reads `brand-*` or
  			 * `ink-*`, so adding them changes no screen that is already built.
  			 */
  			/* Both scales read the CSS variables in globals.css, so the taxi palette,
  			   the shadcn semantic tokens and the public site cannot drift apart.
  			   DEFAULT makes `bg-brand` work as the semantic accent. */
  			brand: {
  				DEFAULT: 'hsl(var(--brand))',
  				foreground: 'hsl(var(--brand-foreground))',
  				50: 'hsl(var(--brand-50))',
  				100: 'hsl(var(--brand-100))',
  				200: 'hsl(var(--brand-200))',
  				300: 'hsl(var(--brand-300))',
  				400: 'hsl(var(--brand-400))',
  				500: 'hsl(var(--brand-500))',
  				600: 'hsl(var(--brand-600))',
  				700: 'hsl(var(--brand-700))',
  				800: 'hsl(var(--brand-800))',
  				900: 'hsl(var(--brand-900))'
  			},
  			ink: {
  				50: 'hsl(var(--ink-50))',
  				100: 'hsl(var(--ink-100))',
  				200: 'hsl(var(--ink-200))',
  				300: 'hsl(var(--ink-300))',
  				400: 'hsl(var(--ink-400))',
  				500: 'hsl(var(--ink-500))',
  				600: 'hsl(var(--ink-600))',
  				700: 'hsl(var(--ink-700))',
  				800: 'hsl(var(--ink-800))',
  				900: 'hsl(var(--ink-900))',
  				950: 'hsl(var(--ink-950))'
  			},
  			/* Status colours, so a success green or a warning amber is one token rather
  			   than a different emerald-600 guessed at on each screen. */
  			success: {
  				DEFAULT: 'hsl(var(--success))',
  				foreground: 'hsl(var(--success-foreground))'
  			},
  			warning: {
  				DEFAULT: 'hsl(var(--warning))',
  				foreground: 'hsl(var(--warning-foreground))'
  			},
  			info: {
  				DEFAULT: 'hsl(var(--info))',
  				foreground: 'hsl(var(--info-foreground))'
  			},
  			grey: 'hsl(var(--grey))',
  			red: {
                    ...colors.red,
  				DEFAULT: 'hsl(var(--red))'
  			},
  			/* DEFAULT is the brand green #4FB783 (--green in globals.css): a surface accent,
  			   paired with green-foreground. Reach for `success` when green must carry small
  			   text. The numbered steps stay Tailwind's, for the handful of existing uses. */
  			green: {
                    ...colors.green,
  				DEFAULT: 'hsl(var(--green))',
  				foreground: 'hsl(var(--green-foreground))'
  			},
  			yellow: {
                    ...colors.yellow,
  				DEFAULT: 'hsl(var(--yellow))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			site: {
  				'hero-from': 'hsl(var(--site-hero-from))',
  				'hero-to': 'hsl(var(--site-hero-to))',
  				'hero-foreground': 'hsl(var(--site-hero-foreground))',
  				'hero-cta': 'hsl(var(--site-hero-cta))',
  				'hero-cta-foreground': 'hsl(var(--site-hero-cta-foreground))',
  				accent: 'hsl(var(--site-accent))',
  				'accent-foreground': 'hsl(var(--site-accent-foreground))',
  				surface: 'hsl(var(--site-surface))',
  				'surface-heading': 'hsl(var(--site-surface-heading))',
  				'surface-foreground': 'hsl(var(--site-surface-foreground))',
  				'surface-muted': 'hsl(var(--site-surface-muted))',
  				'surface-border': 'hsl(var(--site-surface-border))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			}
  		},
  		boxShadow: {
  			card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px -4px rgba(15, 23, 42, 0.08)',
  			lift: '0 12px 32px -8px rgba(15, 23, 42, 0.18)'
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			},
  			gradient: {
  				'0%, 100%': {
  					'background-size': '200% 200%',
  					'background-position': 'left center'
  				},
  				'50%': {
  					'background-size': '200% 200%',
  					'background-position': 'right center'
  				}
  			},
  			'bell-ring': {
  				'0%, 55%, 100%': {
  					transform: 'rotate(0deg)'
  				},
  				'5%': {
  					transform: 'rotate(14deg)'
  				},
  				'10%': {
  					transform: 'rotate(-12deg)'
  				},
  				'15%': {
  					transform: 'rotate(10deg)'
  				},
  				'20%': {
  					transform: 'rotate(-8deg)'
  				},
  				'25%': {
  					transform: 'rotate(6deg)'
  				},
  				'30%': {
  					transform: 'rotate(-4deg)'
  				},
  				'35%': {
  					transform: 'rotate(2deg)'
  				},
  				'40%': {
  					transform: 'rotate(0deg)'
  				}
  			}
  		},
  		animation: {
  			gradient: 'gradient 8s linear infinite',
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out',
  			'gradient-bg': 'gradient 50s ease infinite',
  			'bell-ring': 'bell-ring 2.5s ease-in-out infinite'
  		},
  		backgroundImage: {
  			'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))'
  		}
  	}
  },
  plugins: [require('tailwindcss-animate')],
} satisfies Config;

export default config;
