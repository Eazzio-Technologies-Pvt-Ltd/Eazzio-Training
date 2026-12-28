import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../api/api_client.dart';

class BookScreen extends StatefulWidget {
  const BookScreen({super.key, this.initialService});
  final String? initialService;

  @override
  State<BookScreen> createState() => _BookScreenState();
}

class _BookScreenState extends State<BookScreen> {
  List<Map<String, dynamic>> _services = [];
  Map<String, dynamic>? _selected;
  bool _loadingServices = true;

  String _mode = 'ONLINE';
  DateTime? _date;
  TimeOfDay _time = const TimeOfDay(hour: 10, minute: 0);
  String _duration = '2 hours';
  final _venue = TextEditingController();

  late final TextEditingController _org;
  final _teamSize = TextEditingController();
  late final TextEditingController _name;
  late final TextEditingController _email;
  late final TextEditingController _phone;
  final _notes = TextEditingController();

  bool _consent = false;
  bool _submitting = false;
  String? _message;
  String? _error;

  @override
  void initState() {
    super.initState();
    final u = ApiClient.currentUser ?? {};
    final rawMobile = (u['mobile'] ?? '').toString().replaceAll(RegExp(r'[\s\-()]'), '');
    final phone = rawMobile.startsWith('+91') ? rawMobile.substring(3) : rawMobile.replaceFirst(RegExp(r'^\+'), '');
    _org = TextEditingController(text: (u['organisation'] ?? '').toString());
    _name = TextEditingController(text: (u['name'] ?? '').toString());
    _email = TextEditingController(text: (u['email'] ?? '').toString());
    _phone = TextEditingController(text: phone);
    _loadServices();
  }

  Future<void> _loadServices() async {
    try {
      final res = await ApiClient.dio.get('/services');
      final list = (res.data['services'] as List<dynamic>? ?? [])
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList();
      Map<String, dynamic>? initial;
      if (widget.initialService != null && widget.initialService!.isNotEmpty) {
        final q = widget.initialService!.toLowerCase();
        initial = list.cast<Map<String, dynamic>?>().firstWhere(
              (s) => (s?['name'] ?? '').toString().toLowerCase() == q || (s?['slug'] ?? '').toString().toLowerCase() == q,
              orElse: () => null,
            );
      }
      setState(() {
        _services = list;
        _selected = initial ?? (list.isNotEmpty ? list.first : null);
      });
    } catch (_) {} finally {
      if (mounted) setState(() => _loadingServices = false);
    }
  }

  Future<void> _pickDate() async {
    final now = DateTime.now();
    final picked = await showDatePicker(
      context: context,
      initialDate: _date ?? now.add(const Duration(days: 1)),
      firstDate: now,
      lastDate: now.add(const Duration(days: 365)),
    );
    if (picked != null) setState(() => _date = picked);
  }

  Future<void> _pickTime() async {
    final picked = await showTimePicker(context: context, initialTime: _time);
    if (picked != null) setState(() => _time = picked);
  }

  Future<void> _submit() async {
    if (!_consent) {
      setState(() => _error = 'Please agree to be contacted by Eazzio Training.');
      return;
    }
    if (_mode != 'ONLINE' && _venue.text.trim().isEmpty) {
      setState(() => _error = 'Please enter the preferred venue / city.');
      return;
    }
    setState(() { _submitting = true; _error = null; _message = null; });
    try {
      final hh = _time.hour.toString().padLeft(2, '0');
      final mm = _time.minute.toString().padLeft(2, '0');
      final topic = [
        if (_selected != null) '[Service: ${_selected!['name']}]',
        '[Time: $hh:$mm]',
        '[Duration: $_duration]',
        if (_notes.text.trim().isNotEmpty) _notes.text.trim(),
      ].join(' ');

      final mobile = '+91${_phone.text.replaceAll(RegExp(r'[\s\-()]'), '')}';
      await ApiClient.dio.post('/enquiries', data: {
        'type': 'CORPORATE',
        'organisation': _org.text.trim(),
        'name': _name.text.trim(),
        'email': _email.text.trim(),
        'mobile': mobile,
        'teamSize': _teamSize.text.trim(),
        'location': _mode == 'ONLINE' ? 'Online' : '${_venue.text.trim()} ($_mode)',
        'topic': topic,
        if (_date != null) 'preferredDate': _date!.toIso8601String(),
        'consent': true,
      });
      if (!mounted) return;
      setState(() => _message = 'Booking request saved!');
      context.go('/appointments');
    } catch (e) {
      setState(() => _error = ApiClient.extractError(e, fallback: 'Please check all fields.'));
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final svc = _selected;
    final isBook = svc?['action'] == 'book';
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text('Book a Training Service', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
          const SizedBox(height: 2),
          const Text('Select a service to see its details, then choose your preferred date, time, and venue.', style: TextStyle(fontSize: 12, color: Colors.black54)),
          const SizedBox(height: 14),

          // Section 1: Appointment Details
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('1. Appointment Details', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 10),
                  if (_loadingServices)
                    const LinearProgressIndicator()
                  else
                    DropdownButtonFormField<String>(
                      initialValue: svc?['id']?.toString(),
                      isExpanded: true,
                      decoration: const InputDecoration(labelText: 'Service Type *'),
                      items: _services
                          .map((s) => DropdownMenuItem<String>(
                                value: s['id'].toString(),
                                child: Text((s['name'] ?? '').toString(), overflow: TextOverflow.ellipsis),
                              ))
                          .toList(),
                      onChanged: (id) {
                        setState(() => _selected = _services.firstWhere((s) => s['id'].toString() == id));
                      },
                    ),
                  if (svc != null) ...[
                    const SizedBox(height: 12),
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: const Color(0xFFF8FAFC),
                        borderRadius: BorderRadius.circular(12),
                        border: const Border(left: BorderSide(color: Color(0xFF0CD693), width: 4)),
                      ),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(child: Text((svc['name'] ?? '').toString(), style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14))),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                                decoration: BoxDecoration(color: const Color(0xFFDCFCE7), borderRadius: BorderRadius.circular(999)),
                                child: Text(isBook ? 'Book & Pay' : 'Send Request', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: Color(0xFF16A34A))),
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text((svc['summary'] ?? '').toString(), style: const TextStyle(fontSize: 12, color: Colors.black54)),
                          const SizedBox(height: 8),
                          if (svc['covers'] != null) Text('Covers: ${svc['covers']}', style: const TextStyle(fontSize: 11)),
                          if (svc['forWhom'] != null) Text('For: ${svc['forWhom']}', style: const TextStyle(fontSize: 11)),
                          if (svc['duration'] != null) Text('Duration: ${svc['duration']}', style: const TextStyle(fontSize: 11)),
                          Text('Price: ${svc['price'] ?? 'Quoted on request'}', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w700)),
                          if (svc['extra'] != null) ...[
                            const SizedBox(height: 6),
                            Text('Extra: ${svc['extra']}', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Color(0xFF0D9488))),
                          ],
                        ],
                      ),
                    ),
                  ],
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    initialValue: _mode,
                    decoration: const InputDecoration(labelText: 'Mode *'),
                    items: const [
                      DropdownMenuItem(value: 'ONLINE', child: Text('Online (Live)')),
                      DropdownMenuItem(value: 'ONSITE', child: Text('On-site')),
                      DropdownMenuItem(value: 'HYBRID', child: Text('Hybrid')),
                    ],
                    onChanged: (v) => setState(() => _mode = v ?? 'ONLINE'),
                  ),
                  if (_mode != 'ONLINE') ...[
                    const SizedBox(height: 10),
                    TextField(controller: _venue, decoration: const InputDecoration(labelText: 'Preferred Venue / City *')),
                  ],
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: _pickDate,
                          icon: const Icon(Icons.calendar_today, size: 15),
                          label: Text(_date == null ? 'Preferred Date *' : '${_date!.day}/${_date!.month}/${_date!.year}', style: const TextStyle(fontSize: 12)),
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: OutlinedButton.icon(
                          onPressed: _pickTime,
                          icon: const Icon(Icons.access_time, size: 15),
                          label: Text(_time.format(context), style: const TextStyle(fontSize: 12)),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String>(
                    initialValue: _duration,
                    decoration: const InputDecoration(labelText: 'Session Duration *'),
                    items: const [
                      DropdownMenuItem(value: '90 minutes', child: Text('90 minutes')),
                      DropdownMenuItem(value: '2 hours', child: Text('2 hours')),
                      DropdownMenuItem(value: 'Half day (4 hrs)', child: Text('Half day (4 hrs)')),
                      DropdownMenuItem(value: 'Full day (8 hrs)', child: Text('Full day (8 hrs)')),
                      DropdownMenuItem(value: '2 days', child: Text('2 days')),
                    ],
                    onChanged: (v) => setState(() => _duration = v ?? '2 hours'),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),

          // Section 2: Contact & Organisation
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('2. Contact & Organisation', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 10),
                  TextField(controller: _org, decoration: const InputDecoration(labelText: 'Organisation / College Name *')),
                  const SizedBox(height: 10),
                  TextField(controller: _teamSize, keyboardType: TextInputType.number, decoration: const InputDecoration(labelText: 'Team / Batch Size')),
                  const SizedBox(height: 10),
                  TextField(controller: _name, decoration: const InputDecoration(labelText: 'Contact Person *')),
                  const SizedBox(height: 10),
                  TextField(controller: _email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email *')),
                  const SizedBox(height: 10),
                  TextField(controller: _phone, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Mobile Number *', prefixText: '+91 ')),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),

          // Section 3: Additional Notes
          Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('3. Additional Notes', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 10),
                  TextField(controller: _notes, maxLines: 2, decoration: const InputDecoration(hintText: 'Any extra details (optional)...')),
                  CheckboxListTile(
                    value: _consent,
                    onChanged: (v) => setState(() => _consent = v ?? false),
                    contentPadding: EdgeInsets.zero,
                    title: const Text('I agree to be contacted by Eazzio Training (Eazzio Technologies Pvt Ltd) regarding this request.', style: TextStyle(fontSize: 11)),
                  ),
                  if (_error != null) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(_error!, style: const TextStyle(color: Colors.red, fontSize: 12))),
                  if (_message != null) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(_message!, style: const TextStyle(color: Colors.green, fontSize: 12))),
                  FilledButton(
                    onPressed: _submitting ? null : _submit,
                    child: Text(_submitting ? 'Submitting...' : (isBook ? 'Book Seat & Pay →' : 'Send Request →')),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
