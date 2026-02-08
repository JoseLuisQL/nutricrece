import { memo, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '@components/children/shared';

export interface DateRange {
  from: string | null;
  to: string | null;
}

interface DateRangeFilterProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  onApply: () => void;
  onClear: () => void;
}

const isWeb = Platform.OS === 'web';

export const DateRangeFilter = memo(function DateRangeFilter({
  value,
  onChange,
  onApply,
  onClear,
}: DateRangeFilterProps) {
  const [fromFocused, setFromFocused] = useState(false);
  const [toFocused, setToFocused] = useState(false);

  const hasFilters = value.from || value.to;

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        <Ionicons name="calendar-outline" size={18} color={COLORS.textSecondary} />
        <Text style={styles.label}>Periodo:</Text>
        
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Desde</Text>
          <TextInput
            style={[
              styles.dateInput,
              fromFocused && styles.dateInputFocused,
            ]}
            value={value.from || ''}
            onChangeText={(text) => onChange({ ...value, from: text || null })}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={COLORS.textMuted}
            onFocus={() => setFromFocused(true)}
            onBlur={() => setFromFocused(false)}
            {...(isWeb ? { type: 'date' } : {})}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Hasta</Text>
          <TextInput
            style={[
              styles.dateInput,
              toFocused && styles.dateInputFocused,
            ]}
            value={value.to || ''}
            onChangeText={(text) => onChange({ ...value, to: text || null })}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={COLORS.textMuted}
            onFocus={() => setToFocused(true)}
            onBlur={() => setToFocused(false)}
            {...(isWeb ? { type: 'date' } : {})}
          />
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.applyButton,
            pressed && styles.buttonPressed,
          ]}
          onPress={onApply}
        >
          <Ionicons name="checkmark" size={16} color={COLORS.white} />
          <Text style={styles.applyButtonText}>Aplicar</Text>
        </Pressable>

        {hasFilters && (
          <Pressable
            style={({ pressed }) => [
              styles.clearButton,
              pressed && styles.buttonPressed,
            ]}
            onPress={onClear}
          >
            <Ionicons name="close" size={16} color={COLORS.textSecondary} />
            <Text style={styles.clearButtonText}>Limpiar</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    flexWrap: 'wrap',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  inputLabel: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  dateInput: {
    backgroundColor: COLORS.gray50,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    fontSize: 14,
    color: COLORS.textPrimary,
    minWidth: 140,
    ...(isWeb ? { outlineStyle: 'none' } : {}),
  } as never,
  dateInputFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  applyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.sm,
  },
  applyButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.gray100,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.sm,
  },
  clearButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  buttonPressed: {
    opacity: 0.8,
  },
});
