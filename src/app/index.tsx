import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ProgressRing from '@/components/progress-ring';
import { Fonts, Palette } from '@/constants/theme';
import {
  addWater,
  getGoalMl,
  getTodayEntryCount,
  getTodayTotalMl,
  localDateKey,
  removeLastEntryToday,
  setGoalMl,
} from '@/lib/db';

const GOAL_PRESETS_ML = [2000, 2500, 3000, 3500];

export default function WaterScreen() {
  const [totalMl, setTotalMl] = useState(0);
  const [goalMl, setGoalMlState] = useState(3000);
  const [entryCount, setEntryCount] = useState(0);
  const [goalModalVisible, setGoalModalVisible] = useState(false);
  const [goalInput, setGoalInput] = useState('');
  const dateKeyRef = useRef(localDateKey());

  const refresh = useCallback(() => {
    dateKeyRef.current = localDateKey();
    setTotalMl(getTodayTotalMl());
    setEntryCount(getTodayEntryCount());
    setGoalMlState(getGoalMl());
  }, []);

  useEffect(() => {
    refresh();

    // Re-read when the app returns to the foreground (covers reopening
    // after midnight), and poll the local date so a screen left open
    // across midnight rolls over to the new day's total on its own.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    const interval = setInterval(() => {
      if (localDateKey() !== dateKeyRef.current) refresh();
    }, 30_000);

    return () => {
      sub.remove();
      clearInterval(interval);
    };
  }, [refresh]);

  const handleAdd = (amountMl: number) => {
    addWater(amountMl);
    refresh();
  };

  const handleUndo = () => {
    removeLastEntryToday();
    refresh();
  };

  const openGoalModal = () => {
    setGoalInput(String(goalMl));
    setGoalModalVisible(true);
  };

  const saveGoal = (value: number) => {
    if (!Number.isFinite(value) || value <= 0) {
      setGoalModalVisible(false);
      return;
    }
    setGoalMl(value);
    setGoalModalVisible(false);
    refresh();
  };

  const progress = goalMl > 0 ? totalMl / goalMl : 0;
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.title}>Water</Text>
        <Text style={styles.date}>{today}</Text>
      </View>

      <View style={styles.ringWrap}>
        <ProgressRing size={264} strokeWidth={18} progress={progress}>
          <Text style={styles.totalNumber}>{totalMl}</Text>
          <Text style={styles.totalUnit}>of {goalMl} ml</Text>
          <Text style={styles.percent}>{Math.round(progress * 100)}%</Text>
        </ProgressRing>
      </View>

      <Pressable
        onPress={openGoalModal}
        style={({ pressed }) => [styles.goalRow, pressed && styles.goalRowPressed]}>
        <Text style={styles.goalText}>
          Daily goal: <Text style={styles.goalValue}>{goalMl} ml</Text>
        </Text>
        <Text style={styles.goalEdit}>Edit</Text>
      </Pressable>

      <View style={styles.buttonRow}>
        <Pressable
          onPress={() => handleAdd(250)}
          style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}>
          <Text style={styles.addButtonLabel}>+ Glass</Text>
          <Text style={styles.addButtonAmount}>250 ml</Text>
        </Pressable>
        <Pressable
          onPress={() => handleAdd(500)}
          style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}>
          <Text style={styles.addButtonLabel}>+ Bottle</Text>
          <Text style={styles.addButtonAmount}>500 ml</Text>
        </Pressable>
      </View>

      <Pressable
        onPress={handleUndo}
        disabled={entryCount === 0}
        style={({ pressed }) => [
          styles.undoButton,
          pressed && styles.undoButtonPressed,
          entryCount === 0 && styles.undoButtonDisabled,
        ]}>
        <Text style={[styles.undoLabel, entryCount === 0 && styles.undoLabelDisabled]}>
          Undo last entry
        </Text>
      </Pressable>

      <Modal
        visible={goalModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setGoalModalVisible(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setGoalModalVisible(false)}>
          <Pressable style={styles.modalCard} onPress={() => Keyboard.dismiss()}>
            <Text style={styles.modalTitle}>Daily goal</Text>
            <TextInput
              style={styles.modalInput}
              value={goalInput}
              onChangeText={setGoalInput}
              keyboardType="number-pad"
              maxLength={5}
              placeholder="3000"
              placeholderTextColor={Palette.textMuted}
            />
            <View style={styles.presetRow}>
              {GOAL_PRESETS_ML.map((preset) => (
                <Pressable
                  key={preset}
                  onPress={() => setGoalInput(String(preset))}
                  style={({ pressed }) => [
                    styles.presetChip,
                    pressed && styles.presetChipPressed,
                    goalInput === String(preset) && styles.presetChipActive,
                  ]}>
                  <Text style={styles.presetChipText}>{preset}</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setGoalModalVisible(false)}
                style={({ pressed }) => [styles.modalCancel, pressed && styles.goalRowPressed]}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => saveGoal(parseInt(goalInput, 10))}
                style={({ pressed }) => [styles.modalSave, pressed && styles.addButtonPressed]}>
                <Text style={styles.modalSaveText}>Save</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.background,
    paddingHorizontal: 24,
  },
  header: {
    marginTop: 16,
    marginBottom: 8,
  },
  title: {
    fontFamily: Fonts.heading,
    fontSize: 34,
    color: Palette.text,
  },
  date: {
    fontFamily: Fonts.body,
    fontSize: 15,
    color: Palette.textMuted,
    marginTop: 4,
  },
  ringWrap: {
    alignItems: 'center',
    marginTop: 24,
  },
  totalNumber: {
    fontFamily: Fonts.heading,
    fontSize: 56,
    color: Palette.text,
    lineHeight: 60,
  },
  totalUnit: {
    fontFamily: Fonts.body,
    fontSize: 16,
    color: Palette.textMuted,
    marginTop: 2,
  },
  percent: {
    fontFamily: Fonts.headingSemi,
    fontSize: 15,
    color: Palette.accentText,
    marginTop: 8,
  },
  goalRow: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    gap: 10,
    marginTop: 20,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  goalRowPressed: {
    backgroundColor: Palette.surfacePressed,
  },
  goalText: {
    fontFamily: Fonts.body,
    fontSize: 15,
    color: Palette.textMuted,
  },
  goalValue: {
    fontFamily: Fonts.bodyMedium,
    color: Palette.text,
  },
  goalEdit: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 15,
    color: Palette.accentText,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 14,
    marginTop: 'auto',
  },
  addButton: {
    flex: 1,
    backgroundColor: Palette.accent,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 18,
  },
  addButtonPressed: {
    backgroundColor: Palette.accentPressed,
  },
  addButtonLabel: {
    fontFamily: Fonts.headingSemi,
    fontSize: 18,
    color: Palette.text,
  },
  addButtonAmount: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Palette.text,
    opacity: 0.75,
    marginTop: 2,
  },
  undoButton: {
    alignSelf: 'center',
    marginTop: 14,
    marginBottom: 20,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  undoButtonPressed: {
    backgroundColor: Palette.surfacePressed,
  },
  undoButtonDisabled: {
    opacity: 0.4,
  },
  undoLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 15,
    color: Palette.text,
  },
  undoLabelDisabled: {
    color: Palette.textMuted,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 28,
  },
  modalCard: {
    backgroundColor: Palette.surface,
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  modalTitle: {
    fontFamily: Fonts.heading,
    fontSize: 22,
    color: Palette.text,
    marginBottom: 16,
  },
  modalInput: {
    fontFamily: Fonts.headingSemi,
    fontSize: 28,
    color: Palette.text,
    backgroundColor: Palette.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 16,
    paddingVertical: 12,
    textAlign: 'center',
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  presetChip: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingVertical: 10,
    alignItems: 'center',
  },
  presetChipPressed: {
    backgroundColor: Palette.surfacePressed,
  },
  presetChipActive: {
    borderColor: Palette.accent,
    backgroundColor: Palette.accentFaint,
  },
  presetChipText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 14,
    color: Palette.text,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  modalCancel: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    paddingVertical: 14,
  },
  modalCancelText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 16,
    color: Palette.text,
  },
  modalSave: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: Palette.accent,
    alignItems: 'center',
    paddingVertical: 14,
  },
  modalSaveText: {
    fontFamily: Fonts.headingSemi,
    fontSize: 16,
    color: Palette.text,
  },
});
