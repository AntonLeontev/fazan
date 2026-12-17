@props(['id', 'url', 'title', 'description' => null, 'date' => null, 'photos' => [], 'album' => null, 'cover' => null])

<a class="{{ $attributes->get('class', 'story') }}" href="{{ $url }}" aria-haspopup="dialog" aria-controls="story-{{ $id }}">
    @if ($cover)
        <figure>
            <img src="{{ Vite::asset('resources/images/'.($album ?? $id)."-{$cover}.webp") }}" alt="{{ $photos[$cover] }}" loading="lazy" width="800" height="600">
            <figcaption>{{ $description }}&nbsp;<span aria-hidden="true">→</span></figcaption>
        </figure>
    @elseif (isset($trigger))
        {{ $trigger }}
    @else
        <h3>{{ $title }} <span aria-hidden="true">→</span></h3>
        <p>{{ $description }}</p>
    @endif
</a>

<dialog id="story-{{ $id }}" class="story-modal" aria-labelledby="story-title-{{ $id }}">
    <header>
        <h3 id="story-title-{{ $id }}">{{ $title }}</h3>
        <form method="dialog">
            <button type="submit" autofocus aria-label="Закрыть историю">
                <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 4L20 20M20 4L4 20" fill="none" stroke="currentColor" stroke-width="2"/>
                </svg>
            </button>
        </form>
    </header>
    @if ($photos)
        <div class="story-layout">
            <div class="splide" aria-label="Фотографии. {{ $title }}">
                <div class="splide__track">
                    <ul class="splide__list">
                        @foreach ($photos as $number => $caption)
                            @php($photo = is_int($number) ? ($album ?? $id)."-{$number}" : $number)
                            <li class="splide__slide">
                                <img src="{{ Vite::asset("resources/images/{$photo}.webp") }}" alt="{{ $caption }}" loading="lazy">
                            </li>
                        @endforeach
                    </ul>
                </div>
            </div>
            <div class="story-copy">
                <strong>{{ $date }}</strong>
                {{ $slot }}
                <a class="link" href="{{ $url }}" target="_blank" rel="noopener">Пост в Telegram ↗</a>
            </div>
        </div>
    @else
        <div class="story-article">
            <a class="story-preview" href="{{ $url }}" target="_blank" rel="noopener">
                <img src="{{ Vite::asset("resources/images/{$id}.webp") }}" width="1280" height="720" loading="lazy" alt="">
                <span>Смотреть на YouTube ↗</span>
            </a>
            <div class="story-text">{{ $slot }}</div>
        </div>
    @endif
</dialog>
