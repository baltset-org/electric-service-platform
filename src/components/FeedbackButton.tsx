import Icon from '@/components/ui/icon';

export default function FeedbackButton() {
  const phoneNumber = '+7 (4012) 52-07-25';

  return (
    <a
      href={`tel:${phoneNumber.replace(/\D/g, '')}`}
      className="fixed bottom-6 right-6 bg-gradient-to-br from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-white rounded-full p-4 shadow-xl hover:shadow-2xl transition-all hover:scale-110 z-50 group"
      title="Пozвонить"
    >
      <Icon name="Phone" size={26} className="drop-shadow-md" />
      <span className="absolute -top-1 -right-1 flex h-3 w-3">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
      </span>
    </a>
  );
}