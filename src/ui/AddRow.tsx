import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from './theme';

type Props = {
  placeholder: string;
  inputTestID: string;
  addTestID: string;
  /** Return true when the item was accepted (input is then cleared). */
  onAdd: (text: string) => boolean;
};

export function AddRow({ placeholder, inputTestID, addTestID, onAdd }: Props) {
  const [text, setText] = useState('');
  const submit = () => {
    if (onAdd(text)) setText('');
  };
  return (
    <View style={styles.row}>
      <TextInput
        testID={inputTestID}
        style={styles.input}
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        onSubmitEditing={submit}
        returnKeyType="done"
      />
      <Pressable testID={addTestID} onPress={submit} hitSlop={8}>
        <Text style={styles.add}>Add</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.textMuted,
    paddingVertical: 8,
  },
  input: { flex: 1, color: theme.text, fontSize: 15 },
  add: { color: theme.wood, fontWeight: '700', fontSize: 14, paddingLeft: 12 },
});
