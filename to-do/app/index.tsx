import React, { useState, useCallback, useMemo } from "react";
import {
  Text,
  View,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ScrollView,
} from "react-native";
import { Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Calendar, DateData } from "react-native-calendars";

interface Todo {
  id: string;
  text: string;
  completed: boolean;
  date: string; // YYYY-MM-DD format
  createdAt: Date;
}

// Helper to get today's date in YYYY-MM-DD format
const getTodayString = () => {
  const today = new Date();
  return today.toISOString().split("T")[0];
};

// Helper to format date for display
const formatDateDisplay = (dateString: string) => {
  const date = new Date(dateString + "T00:00:00");
  const today = getTodayString();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowString = tomorrow.toISOString().split("T")[0];

  if (dateString === today) {
    return "Today";
  } else if (dateString === tomorrowString) {
    return "Tomorrow";
  }
  
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
  });
};

export default function Index() {
  const [todosByDate, setTodosByDate] = useState<Record<string, Todo[]>>({});
  const [inputText, setInputText] = useState("");
  const [selectedDate, setSelectedDate] = useState(getTodayString());
  const [showCalendar, setShowCalendar] = useState(false);
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");

  // Get todos for selected date
  const todos = todosByDate[selectedDate] || [];

  const addTodo = useCallback(() => {
    if (inputText.trim() === "") {
      if (Platform.OS === "web") {
        window.alert("Please enter a task");
      } else {
        Alert.alert("Error", "Please enter a task");
      }
      return;
    }

    const newTodo: Todo = {
      id: Date.now().toString(),
      text: inputText.trim(),
      completed: false,
      date: selectedDate,
      createdAt: new Date(),
    };

    setTodosByDate((prev) => ({
      ...prev,
      [selectedDate]: [newTodo, ...(prev[selectedDate] || [])],
    }));
    setInputText("");
  }, [inputText, selectedDate]);

  const toggleTodo = useCallback((id: string) => {
    setTodosByDate((prev) => ({
      ...prev,
      [selectedDate]: (prev[selectedDate] || []).map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      ),
    }));
  }, [selectedDate]);

  const deleteTodo = useCallback((id: string) => {
    const doDelete = () => {
      setTodosByDate((prev) => ({
        ...prev,
        [selectedDate]: (prev[selectedDate] || []).filter((todo) => todo.id !== id),
      }));
    };

    if (Platform.OS === "web") {
      const confirmed = window.confirm("Are you sure you want to delete this task?");
      if (confirmed) {
        doDelete();
      }
    } else {
      Alert.alert("Delete Task", "Are you sure you want to delete this task?", [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: doDelete },
      ]);
    }
  }, [selectedDate]);

  const clearCompleted = useCallback(() => {
    const completedCount = todos.filter((t) => t.completed).length;
    if (completedCount === 0) {
      if (Platform.OS === "web") {
        window.alert("No completed tasks to clear");
      } else {
        Alert.alert("Info", "No completed tasks to clear");
      }
      return;
    }

    const doClear = () => {
      setTodosByDate((prev) => ({
        ...prev,
        [selectedDate]: (prev[selectedDate] || []).filter((todo) => !todo.completed),
      }));
    };

    if (Platform.OS === "web") {
      const confirmed = window.confirm(`Are you sure you want to delete ${completedCount} completed task(s)?`);
      if (confirmed) {
        doClear();
      }
    } else {
      Alert.alert(
        "Clear Completed",
        `Are you sure you want to delete ${completedCount} completed task(s)?`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Clear", style: "destructive", onPress: doClear },
        ]
      );
    }
  }, [todos, selectedDate]);

  // Calculate marked dates for calendar (dates with todos)
  const markedDates = useMemo(() => {
    const marks: Record<string, any> = {};
    
    // Mark all dates that have todos
    Object.keys(todosByDate).forEach((date) => {
      const dateTodos = todosByDate[date];
      if (dateTodos && dateTodos.length > 0) {
        const hasActive = dateTodos.some((t) => !t.completed);
        const hasCompleted = dateTodos.some((t) => t.completed);
        
        marks[date] = {
          marked: true,
          dotColor: hasActive ? "#4A90D9" : "#4CAF50",
        };
      }
    });

    // Mark selected date
    marks[selectedDate] = {
      ...marks[selectedDate],
      selected: true,
      selectedColor: "#4A90D9",
    };

    return marks;
  }, [todosByDate, selectedDate]);

  const filteredTodos = todos.filter((todo) => {
    if (filter === "active") return !todo.completed;
    if (filter === "completed") return todo.completed;
    return true;
  });

  const activeCount = todos.filter((t) => !t.completed).length;
  const completedCount = todos.filter((t) => t.completed).length;

  // Count total tasks across all dates
  const totalTasks = useMemo(() => {
    return Object.values(todosByDate).reduce((sum, dateTodos) => sum + dateTodos.length, 0);
  }, [todosByDate]);

  const handleDayPress = (day: DateData) => {
    setSelectedDate(day.dateString);
    setShowCalendar(false);
  };

  const renderTodoItem = ({ item }: { item: Todo }) => (
    <View style={styles.todoItem}>
      <TouchableOpacity
        style={styles.checkbox}
        onPress={() => toggleTodo(item.id)}
      >
        <Ionicons
          name={item.completed ? "checkmark-circle" : "ellipse-outline"}
          size={28}
          color={item.completed ? "#4CAF50" : "#757575"}
        />
      </TouchableOpacity>
      <View style={styles.todoTextContainer}>
        <Text
          style={[
            styles.todoText,
            item.completed && styles.todoTextCompleted,
          ]}
        >
          {item.text}
        </Text>
      </View>
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => deleteTodo(item.id)}
      >
        <Ionicons name="trash-outline" size={22} color="#FF5252" />
      </TouchableOpacity>
    </View>
  );

  const renderEmptyList = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="clipboard-outline" size={80} color="#BDBDBD" />
      <Text style={styles.emptyText}>
        {filter === "all"
          ? `No tasks for ${formatDateDisplay(selectedDate)}!\nTap + to add a task.`
          : filter === "active"
          ? "No active tasks!"
          : "No completed tasks!"}
      </Text>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <Stack.Screen
        options={{
          title: "📝 My Todo List",
          headerTitleAlign: "center",
        }}
      />

      {/* Date Selector */}
      <TouchableOpacity
        style={styles.dateSelector}
        onPress={() => setShowCalendar(true)}
      >
        <View style={styles.dateSelectorContent}>
          <Ionicons name="calendar" size={24} color="#4A90D9" />
          <View style={styles.dateTextContainer}>
            <Text style={styles.dateLabel}>Selected Date</Text>
            <Text style={styles.dateText}>{formatDateDisplay(selectedDate)}</Text>
          </View>
        </View>
        <View style={styles.dateBadge}>
          <Text style={styles.dateBadgeText}>{todos.length} tasks</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color="#757575" />
      </TouchableOpacity>

      {/* Calendar Modal */}
      <Modal
        visible={showCalendar}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCalendar(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Date</Text>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setShowCalendar(false)}
              >
                <Ionicons name="close" size={28} color="#333" />
              </TouchableOpacity>
            </View>
            <Calendar
              onDayPress={handleDayPress}
              markedDates={markedDates}
              theme={{
                backgroundColor: "#ffffff",
                calendarBackground: "#ffffff",
                textSectionTitleColor: "#b6c1cd",
                selectedDayBackgroundColor: "#4A90D9",
                selectedDayTextColor: "#ffffff",
                todayTextColor: "#4A90D9",
                dayTextColor: "#2d4150",
                textDisabledColor: "#d9e1e8",
                dotColor: "#4A90D9",
                selectedDotColor: "#ffffff",
                arrowColor: "#4A90D9",
                monthTextColor: "#333",
                indicatorColor: "#4A90D9",
                textDayFontWeight: "500",
                textMonthFontWeight: "bold",
                textDayHeaderFontWeight: "500",
                textDayFontSize: 16,
                textMonthFontSize: 18,
                textDayHeaderFontSize: 14,
              }}
            />
            <View style={styles.calendarLegend}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: "#4A90D9" }]} />
                <Text style={styles.legendText}>Has active tasks</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: "#4CAF50" }]} />
                <Text style={styles.legendText}>All completed</Text>
              </View>
            </View>
            <Text style={styles.totalTasksText}>
              Total: {totalTasks} task{totalTasks !== 1 ? "s" : ""} across all dates
            </Text>
          </View>
        </View>
      </Modal>

      {/* Input Section */}
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          placeholder={`Add task for ${formatDateDisplay(selectedDate)}...`}
          placeholderTextColor="#9E9E9E"
          value={inputText}
          onChangeText={setInputText}
          onSubmitEditing={addTodo}
          returnKeyType="done"
        />
        <TouchableOpacity style={styles.addButton} onPress={addTodo}>
          <Ionicons name="add" size={28} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        {(["all", "active", "completed"] as const).map((f) => (
          <TouchableOpacity
            key={f}
            style={[styles.filterButton, filter === f && styles.filterButtonActive]}
            onPress={() => setFilter(f)}
          >
            <Text
              style={[
                styles.filterText,
                filter === f && styles.filterTextActive,
              ]}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
              {f === "all" && ` (${todos.length})`}
              {f === "active" && ` (${activeCount})`}
              {f === "completed" && ` (${completedCount})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Todo List */}
      <FlatList
        data={filteredTodos}
        renderItem={renderTodoItem}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={renderEmptyList}
        contentContainerStyle={filteredTodos.length === 0 ? styles.emptyList : styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {/* Footer */}
      {todos.length > 0 && (
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            {activeCount} task{activeCount !== 1 ? "s" : ""} remaining
          </Text>
          {completedCount > 0 && (
            <TouchableOpacity onPress={clearCompleted}>
              <Text style={styles.clearText}>Clear Completed</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F5F5",
  },
  dateSelector: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  dateSelectorContent: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  dateTextContainer: {
    marginLeft: 12,
  },
  dateLabel: {
    fontSize: 12,
    color: "#757575",
  },
  dateText: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#333",
  },
  dateBadge: {
    backgroundColor: "#E3F2FD",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  dateBadgeText: {
    fontSize: 12,
    color: "#4A90D9",
    fontWeight: "600",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    width: "90%",
    maxWidth: 400,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
  },
  closeButton: {
    padding: 4,
  },
  calendarLegend: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 16,
    gap: 20,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
    color: "#757575",
  },
  totalTasksText: {
    textAlign: "center",
    marginTop: 12,
    fontSize: 14,
    color: "#4A90D9",
    fontWeight: "600",
  },
  inputContainer: {
    flexDirection: "row",
    padding: 16,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  input: {
    flex: 1,
    height: 50,
    backgroundColor: "#F5F5F5",
    borderRadius: 25,
    paddingHorizontal: 20,
    fontSize: 16,
    color: "#333",
    marginRight: 12,
  },
  addButton: {
    width: 50,
    height: 50,
    backgroundColor: "#4A90D9",
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#4A90D9",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  filterContainer: {
    flexDirection: "row",
    backgroundColor: "#fff",
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#E0E0E0",
  },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 20,
    marginHorizontal: 4,
  },
  filterButtonActive: {
    backgroundColor: "#E3F2FD",
  },
  filterText: {
    fontSize: 14,
    color: "#757575",
    fontWeight: "500",
  },
  filterTextActive: {
    color: "#4A90D9",
    fontWeight: "bold",
  },
  listContent: {
    padding: 16,
  },
  todoItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  checkbox: {
    marginRight: 12,
  },
  todoTextContainer: {
    flex: 1,
  },
  todoText: {
    fontSize: 16,
    color: "#333",
    lineHeight: 22,
  },
  todoTextCompleted: {
    textDecorationLine: "line-through",
    color: "#9E9E9E",
  },
  deleteButton: {
    padding: 8,
    marginLeft: 8,
  },
  emptyList: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 80,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    color: "#9E9E9E",
    textAlign: "center",
    lineHeight: 24,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#E0E0E0",
  },
  footerText: {
    fontSize: 14,
    color: "#757575",
  },
  clearText: {
    fontSize: 14,
    color: "#FF5252",
    fontWeight: "600",
  },
});
