/// Converts a database role string like `AMBULANCE_STAFF` or `DUTY_STAFF`
/// into a readable title-case form like `Ambulance Staff`.
///
/// Returns the original [role] unchanged if it is empty or `null`.
String formatRole(String? role) {
  if (role == null || role.trim().isEmpty) return role ?? '';
  return role
      .split(RegExp(r'[_\s]+'))
      .map((w) =>
          w.isEmpty ? '' : '${w[0].toUpperCase()}${w.substring(1).toLowerCase()}')
      .join(' ');
}
