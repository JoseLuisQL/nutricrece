import { memo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '@components/children/shared';

interface ExportButtonsProps {
  onExportExcel: () => Promise<void>;
  onExportPDF: () => Promise<void>;
}

export const ExportButtons = memo(function ExportButtons({
  onExportExcel,
  onExportPDF,
}: ExportButtonsProps) {
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportingPDF, setExportingPDF] = useState(false);

  const handleExportExcel = async () => {
    setExportingExcel(true);
    try {
      await onExportExcel();
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportPDF = async () => {
    setExportingPDF(true);
    try {
      await onExportPDF();
    } finally {
      setExportingPDF(false);
    }
  };

  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [
          styles.button,
          styles.excelButton,
          pressed && styles.buttonPressed,
          exportingExcel && styles.buttonDisabled,
        ]}
        onPress={handleExportExcel}
        disabled={exportingExcel || exportingPDF}
      >
        {exportingExcel ? (
          <ActivityIndicator size="small" color={COLORS.white} />
        ) : (
          <Ionicons name="document-outline" size={18} color={COLORS.white} />
        )}
        <Text style={styles.buttonText}>Excel</Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [
          styles.button,
          styles.pdfButton,
          pressed && styles.buttonPressed,
          exportingPDF && styles.buttonDisabled,
        ]}
        onPress={handleExportPDF}
        disabled={exportingExcel || exportingPDF}
      >
        {exportingPDF ? (
          <ActivityIndicator size="small" color={COLORS.white} />
        ) : (
          <Ionicons name="document-text-outline" size={18} color={COLORS.white} />
        )}
        <Text style={styles.buttonText}>PDF</Text>
      </Pressable>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  excelButton: {
    backgroundColor: COLORS.success,
  },
  pdfButton: {
    backgroundColor: COLORS.danger,
  },
  buttonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
