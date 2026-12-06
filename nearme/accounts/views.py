
from django.shortcuts import render, redirect
from django.contrib.auth import login

from .forms import RegistrationForm


def register(request):

    if request.user.is_authenticated:
        return redirect('map_home')

    if request.method == 'POST':

        form = RegistrationForm(request.POST)

        if form.is_valid():

            user = form.save(commit=False)

            user.is_staff = False
            user.is_superuser = False

            user.save()

            login(request, user)

            return redirect('map_home')

    else:

        form = RegistrationForm()

    return render(
        request,
        'registration/register.html',
        {'form': form}
    )