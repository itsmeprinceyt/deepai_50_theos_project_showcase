# Core Working Idea of the application

1. remove next-js boiler plate code 
2. clean the public folder 
3. make a root/scripts/dev-clean.mjs where running npm run dev:clean stops the running server on port and then deletes .next folder then runs the npm run dev
4. update next.config.ts to turn off the trailingSlash and turn off the dev indicator
5. read the full text and then figure out which package to install, here are some of my suggestions
- sql lite
- prisma orm
- lucide react
- motion package for smooth animation 
6. I want you to build a project in which there would user can write username and password then it'll check for unique username and then the account is ready
7. then that user can create their own organization and we can edit or delete this organization as well and deleting would delete all the project associated with this
8. we can then create projects inside that organization, attach GitHub repo link and give it a project name and choose from a predefined color and we can edit this info as well.
9. lastly we can create issues in this projects which would take title, description and description would support basic markdown, and it'll have a priority status label predefined from not important, low priorty, medium priority, high proioty , urgent priority
10. then in the organization dashboard we will see all the projects 
11 then in the project dashboard we will see all the active priority and it'll have a search bar above and we can search through the title and description and also sort priority wise
12. we can also invite our friend to this organization and it'll have a invite icon on the right side of the organization name and when we click on it a popup will appear and it will ask for the username of the friend and if that friend exists a invite request would go to them
13. now to the friends POV if they accept it, the friend's own organization will now show under 'My Organization' and other organization will show under, 'Other Organization' 
14. and if that friend is part of the organization so they can also do everything which the main organization owner / creator can do
15. and if possible please make a organization team manager in which by default the owner /creator will have Owner role and other people will have manager role and if they have manager role then they can only read the projects and the issues and change the status to new status, if the role is Admin then they can do everything the owner can do except kick out the owner of that organization or remove their access.


# UI / UX

1. make a footer and a navbar, and in the navbar just have a profile button on the right side and on the left side give a home button
2. landing hero page has to be simple one viewport page like only with a get started button which will take us to login page
3. login page will have, no account? then it will take to register page
4. use lucide icon wherever possible
5. color pallete will be black with light golden color to give that premium look
6. do not over do animation 
7. do not over do the shadow and stuff
8. make sure keep the mobile responsiveness in mind
9. do not overcook for ui , make sure all the functionalities are build first because im low on tokens so i do not want that the project is stopped in the middle.

# DOCUMENTATION TIME ( ONLY DO THIS SECTION AT THE END

1. make a folder inside src/assets/docs/ & make a documentation which covers this below:
a) about project ui ux
b) about project structure like how it is structured
c) guide for making changes in the database
d) make a app-code-map which will tell where is what and how it is working so that the codebase does not have any duplicate function being remade into every page and being used again and again.