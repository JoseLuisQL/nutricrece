import { styled, Button as TamaguiButton, GetProps } from 'tamagui';

// Base Button with variants
export const Button = styled(TamaguiButton, {
  name: 'Button',
  borderRadius: '$2',
  paddingHorizontal: '$3',
  paddingVertical: '$2',
  fontWeight: '600',
  fontSize: '$3',
  pressStyle: {
    opacity: 0.85,
    scale: 0.98,
  },
  disabledStyle: {
    opacity: 0.5,
  },
  animation: 'fast',

  variants: {
    variant: {
      primary: {
        backgroundColor: '$primary',
        color: '$white',
        hoverStyle: {
          backgroundColor: '$primaryHover',
        },
        pressStyle: {
          backgroundColor: '$primaryPress',
          opacity: 0.85,
          scale: 0.98,
        },
      },
      secondary: {
        backgroundColor: '$secondary',
        color: '$white',
        hoverStyle: {
          backgroundColor: '$secondaryHover',
        },
        pressStyle: {
          backgroundColor: '$secondaryPress',
          opacity: 0.85,
          scale: 0.98,
        },
      },
      outline: {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: '$primary',
        color: '$primary',
        hoverStyle: {
          backgroundColor: '$backgroundHover',
        },
        pressStyle: {
          backgroundColor: '$backgroundPress',
          opacity: 0.85,
          scale: 0.98,
        },
      },
      danger: {
        backgroundColor: '$danger',
        color: '$white',
        hoverStyle: {
          backgroundColor: '$dangerBackground',
        },
        pressStyle: {
          backgroundColor: '$danger',
          opacity: 0.85,
          scale: 0.98,
        },
      },
      brandPrimary: {
        backgroundColor: '$brandTeal',
        color: '$white',
        hoverStyle: {
          backgroundColor: '$brandTealHover',
        },
        pressStyle: {
          backgroundColor: '$brandTealPress',
          opacity: 0.85,
          scale: 0.98,
        },
      },
      brandOutline: {
        backgroundColor: '$white',
        borderWidth: 2,
        borderColor: '$brandTeal',
        color: '$brandTeal',
        hoverStyle: {
          backgroundColor: '$brandBackground',
        },
        pressStyle: {
          backgroundColor: '$brandBackground',
          opacity: 0.85,
          scale: 0.98,
        },
      },
    },
    size: {
      small: {
        paddingHorizontal: '$2',
        paddingVertical: '$1',
        fontSize: '$2',
        height: '$4',
      },
      medium: {
        paddingHorizontal: '$3',
        paddingVertical: '$2',
        fontSize: '$3',
        height: '$5',
      },
      large: {
        paddingHorizontal: '$4',
        paddingVertical: '$3',
        fontSize: '$4',
        height: '$6',
      },
    },
    fullWidth: {
      true: {
        width: '100%',
      },
    },
    pill: {
      true: {
        borderRadius: 25,
      },
    },
  } as const,

  defaultVariants: {
    variant: 'primary',
    size: 'medium',
  },
});

export type ButtonProps = GetProps<typeof Button>;
