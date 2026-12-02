// Mock messaging threads. Replace with a real-time backend (websocket/API) later.

export const conversations = [
  {
    id: 'conv-1',
    clientName: 'Anjali Deshmukh',
    lastMessage: 'Thank you, I will send the agreement copy shortly.',
    lastMessageAt: '2:41 PM',
    unread: 2,
    messages: [
      { id: 1, from: 'client', text: 'Hello ma\'am, I wanted to discuss my rental agreement before signing.', time: '2:12 PM' },
      { id: 2, from: 'lawyer', text: 'Of course, Anjali. Please share the draft whenever ready.', time: '2:15 PM' },
      { id: 3, from: 'client', text: 'Sharing it now. Mainly concerned about the exit clause.', time: '2:20 PM' },
      { id: 4, from: 'client', text: 'Thank you, I will send the agreement copy shortly.', time: '2:41 PM' },
    ],
  },
  {
    id: 'conv-2',
    clientName: 'Karan Malhotra',
    lastMessage: 'Can we move the call to 7 PM instead?',
    lastMessageAt: '11:05 AM',
    unread: 0,
    messages: [
      { id: 1, from: 'client', text: 'Good morning, looking forward to our consultation.', time: '10:50 AM' },
      { id: 2, from: 'lawyer', text: 'Good morning Karan, see you at 6:30 PM.', time: '10:55 AM' },
      { id: 3, from: 'client', text: 'Can we move the call to 7 PM instead?', time: '11:05 AM' },
    ],
  },
  {
    id: 'conv-3',
    clientName: 'Fatima Sheikh',
    lastMessage: 'Received the verified title report, thank you!',
    lastMessageAt: 'Yesterday',
    unread: 0,
    messages: [
      { id: 1, from: 'lawyer', text: 'I have completed the title verification, sending the report now.', time: 'Yesterday' },
      { id: 2, from: 'client', text: 'Received the verified title report, thank you!', time: 'Yesterday' },
    ],
  },
]
